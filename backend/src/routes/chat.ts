import { Router } from 'express';
import { authenticate, optionalAuth } from '@/middleware/auth';
import { validate } from '@/middleware/validation';
import { EventService } from '@/services/eventService';
import { OpenAIService } from '@/services/openaiService';
import { format, startOfWeek, endOfWeek, isAfter, isBefore, isSameDay, addDays, startOfDay, endOfDay } from 'date-fns';
import { pl, enUS } from 'date-fns/locale';
import Joi from 'joi';
import OpenAI from 'openai';

const router = Router();

// Apply optional authentication to all routes (since we're working with localStorage data)
router.use(optionalAuth);

// Chat schemas
const sendMessageSchema = Joi.object({
  message: Joi.string().required().min(1).max(2000),
  context: Joi.object({
    conversationId: Joi.string().optional(),
    timestamp: Joi.string().optional(),
    language: Joi.string().optional(),
    events: Joi.array().optional() // Add events array from frontend
  }).optional()
});

// Simple conversation memory (in production this should be in database)
const conversationMemory = new Map<string, Array<{role: string, content: string, timestamp: Date}>>();

// Function to detect event creation commands
const detectEventCreation = (message: string, language: string = 'pl') => {
  const query = message.toLowerCase();
  const isPolish = language === 'pl';
  
  console.log('DetectEventCreation called with message:', message);
  console.log('Query (lowercase):', query);
  console.log('Language:', language);
  
  // Polish patterns - including "spotkanie z" which implies scheduling
  const createPatterns = [
    'dodaj', 'utworz', 'zaplanuj', 'dodać', 'utwórz', 'zaplanować',
    'stwórz', 'stworz', 'zapisz', 'umów', 'umow', 'spotkanie z'
  ];
  
  // English patterns
  const createPatternsEn = [
    'add', 'create', 'schedule', 'plan', 'book', 'set up', 'make'
  ];
  
  const patterns = isPolish ? createPatterns : createPatternsEn;
  const hasCreatePattern = patterns.some(pattern => query.includes(pattern));
  
  console.log('Patterns to check:', patterns);
  console.log('Has create pattern:', hasCreatePattern);
  
  if (!hasCreatePattern) {
    console.log('No create pattern found, returning null');
    return null;
  }
  
  // Extract event details
  const eventDetails: any = {
    isEventCreation: true,
    title: '',
    location: '',
    priority: 'p3', // default medium priority
    isAllDay: false,
    startTime: null,
    endTime: null
  };
  
  // Detect all-day events
  if (query.includes('całodniow') || query.includes('caly dzien') || query.includes('all day') || query.includes('whole day')) {
    eventDetails.isAllDay = true;
  }
  
  // Extract location - look for specific patterns like "kawiarni A100 w białymstoku"
  const locationPatterns = [
    /w kawiarni ([^w]+)/i,
    /w restauracji ([^w]+)/i,
    /w ([^w\s]+\s*\w*\d*)\s+w\s+(\w+)/i, // "w A100 w białymstoku"
    /w\s+([^,]+)/i // general "w" pattern
  ];
  
  for (const pattern of locationPatterns) {
    const match = query.match(pattern);
    if (match) {
      if (match.length > 2) {
        // Pattern with city: "kawiarni A100 w białymstoku"
        eventDetails.location = `${match[1].trim()}, ${match[2].trim().charAt(0).toUpperCase() + match[2].trim().slice(1)}`;
      } else {
        eventDetails.location = match[1].trim();
        // Add city if found separately
        const cities = ['białystok', 'warszawa', 'kraków', 'gdańsk', 'poznań', 'wrocław', 'łódź'];
        for (const city of cities) {
          if (query.includes(city) && !eventDetails.location.toLowerCase().includes(city)) {
            eventDetails.location += `, ${city.charAt(0).toUpperCase() + city.slice(1)}`;
            break;
          }
        }
      }
      break;
    }
  }
  
  // If no location found with patterns, try simple city detection
  if (!eventDetails.location) {
    const cities = ['białystok', 'warszawa', 'kraków', 'gdańsk', 'poznań', 'wrocław', 'łódź'];
    for (const city of cities) {
      if (query.includes(city)) {
        eventDetails.location = city.charAt(0).toUpperCase() + city.slice(1);
        break;
      }
    }
  }
  
  // Extract specific times (e.g., "13 do 16", "10:30-12:00")
  const timePattern = /(\d{1,2}):?(\d{0,2})\s*(?:do|to|-|–)\s*(\d{1,2}):?(\d{0,2})/i;
  const timeMatch = query.match(timePattern);
  
  let baseDate = new Date();
  
  // Extract time references
  if (query.includes('jutro') || query.includes('tomorrow')) {
    baseDate = addDays(new Date(), 1);
  } else if (query.includes('dziś') || query.includes('today')) {
    baseDate = new Date();
  } else {
    // Default to tomorrow if no time specified
    baseDate = addDays(new Date(), 1);
  }
  
  if (timeMatch) {
    // Parse specific times
    const startHour = parseInt(timeMatch[1]);
    const startMinute = parseInt(timeMatch[2] || '0');
    const endHour = parseInt(timeMatch[3]);
    const endMinute = parseInt(timeMatch[4] || '0');
    
    eventDetails.startTime = new Date(baseDate);
    eventDetails.startTime.setHours(startHour, startMinute, 0, 0);
    
    eventDetails.endTime = new Date(baseDate);
    eventDetails.endTime.setHours(endHour, endMinute, 0, 0);
    
    eventDetails.isAllDay = false;
  } else {
    // No specific time, use all-day or default times
    eventDetails.startTime = eventDetails.isAllDay ? startOfDay(baseDate) : baseDate;
    eventDetails.endTime = eventDetails.isAllDay ? endOfDay(baseDate) : addDays(baseDate, 0);
  }
  
  // Extract event title - handle "spotkanie z X" format
  if (query.includes('spotkanie z')) {
    const spotkanieParts = query.split('spotkanie z');
    if (spotkanieParts.length > 1) {
      const withWho = spotkanieParts[1].trim().split(' ')[0];
      eventDetails.title = `Spotkanie z ${withWho}`;
    } else {
      eventDetails.title = 'Spotkanie';
    }
  } else {
    // Regular event type detection
    const eventWords = [
      { pattern: 'koncert', title: 'Koncert' },
      { pattern: 'spotkanie', title: 'Spotkanie' },
      { pattern: 'wydarzenie', title: 'Wydarzenie' },
      { pattern: 'meeting', title: 'Meeting' },
      { pattern: 'concert', title: 'Concert' },
      { pattern: 'event', title: 'Event' }
    ];
    
    for (const { pattern, title } of eventWords) {
      if (query.includes(pattern)) {
        eventDetails.title = title;
        break;
      }
    }
    
    // If no specific event type found, use generic title
    if (!eventDetails.title) {
      eventDetails.title = isPolish ? 'Wydarzenie' : 'Event';
    }
  }
  
  // Extract priority
  if (query.includes('ważn') || query.includes('pilne') || query.includes('urgent') || query.includes('important')) {
    eventDetails.priority = 'p1';
  } else if (query.includes('niski') || query.includes('low')) {
    eventDetails.priority = 'p4';
  }
  
  return eventDetails;
};

// Helper function to analyze user query and fetch relevant events
const analyzeQueryAndFetchEvents = async (userId: string, message: string, language: string = 'pl', providedEvents: any[] = []) => {
  const now = new Date();
  const locale = language === 'pl' ? pl : enUS;
  
  // Convert message to lowercase for analysis
  const query = message.toLowerCase();
  
  // Define date ranges based on query
  let startDate: Date | undefined;
  let endDate: Date | undefined;
  
  if (query.includes('dziś') || query.includes('today')) {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  } else if (query.includes('jutro') || query.includes('tomorrow')) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    startDate = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
    endDate = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 23, 59, 59);
  } else if (query.includes('niedziel') || query.includes('sunday')) {
    // Find next Sunday
    const daysUntilSunday = (7 - now.getDay()) % 7;
    const nextSunday = new Date(now);
    if (daysUntilSunday === 0 && now.getDay() === 0) {
      // It's already Sunday
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    } else {
      nextSunday.setDate(now.getDate() + (daysUntilSunday === 0 ? 7 : daysUntilSunday));
      startDate = new Date(nextSunday.getFullYear(), nextSunday.getMonth(), nextSunday.getDate());
      endDate = new Date(nextSunday.getFullYear(), nextSunday.getMonth(), nextSunday.getDate(), 23, 59, 59);
    }
  } else if (query.includes('w tym tygodniu') || query.includes('this week')) {
    startDate = startOfWeek(now, { locale });
    endDate = endOfWeek(now, { locale });
  } else {
    // Default to upcoming events (next 7 days)
    startDate = now;
    endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
  
  // Use provided events from frontend (localStorage) instead of database
  let events = providedEvents;
  
  // Filter events based on date range if specified
  if (startDate && endDate) {
    events = providedEvents.filter(event => {
      const eventStart = new Date(event.start || event.startTime);
      return eventStart >= startDate && eventStart <= endDate;
    });
  }
  
  return { events, startDate, endDate, locale };
};

// Generate response based on events
const generateResponse = (events: any[], query: string, language: string, locale: any, dateRange?: { startDate?: Date, endDate?: Date }) => {
  const isPolish = language === 'pl';
  
  if (events.length === 0) {
    if (query.includes('niedziel') || query.includes('sunday')) {
      return isPolish 
        ? 'Nie widzę w Twoim kalendarzu żadnych wydarzeń zaplanowanych na najbliższą niedzielę. Czy chciałbyś coś zaplanować?'
        : 'I don\'t see any events scheduled for this Sunday in your calendar. Would you like to schedule something?';
    }
    return isPolish 
      ? 'Nie masz żadnych wydarzeń w tym okresie. Czy chciałbyś coś zaplanować?'
      : 'You don\'t have any events in this period. Would you like to schedule something?';
  }
  
  const eventsList = events.map(event => {
    const startTime = format(new Date(event.startTime), 'HH:mm', { locale });
    const endTime = format(new Date(event.endTime), 'HH:mm', { locale });
    const date = format(new Date(event.startTime), 'dd.MM', { locale });
    
    return `• ${event.title} (${date} ${startTime}-${endTime})`;
  }).join('\n');
  
  if (query.includes('niedziel') || query.includes('sunday')) {
    return isPolish 
      ? `Oto co masz zaplanowane na niedzielę:\n\n${eventsList}`
      : `Here's what you have scheduled for Sunday:\n\n${eventsList}`;
  }
  
  return isPolish 
    ? `Oto Twoje nadchodzące wydarzenia:\n\n${eventsList}`
    : `Here are your upcoming events:\n\n${eventsList}`;
};

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Chat routes
router.post('/message', validate(sendMessageSchema), async (req, res) => {
  try {
    const { message, context } = req.body;
    const language = context?.language || 'pl';
    const userId = req.user?.id || 'anonymous';
    const conversationId = context?.conversationId || `conv_${userId}_${Date.now()}`;
    
    // Store user message in conversation memory
    if (!conversationMemory.has(conversationId)) {
      conversationMemory.set(conversationId, []);
      console.log(`Created new conversation: ${conversationId}`);
    }
    const conversation = conversationMemory.get(conversationId)!;
    conversation.push({ role: 'user', content: message, timestamp: new Date() });
    
    console.log(`Conversation ${conversationId} now has ${conversation.length} messages`);
    console.log('Recent conversation:', conversation.slice(-2));
    
    // Get conversation context for better understanding
    const recentMessages = conversation.slice(-6); // Last 6 messages for context
    const providedEvents = context?.events || [];
    
    let responseContent = '';
    let responseType = 'text';
    let responseMetadata: any = { confidence: 0.95 };
    
    // Use OpenAI to generate intelligent responses
    if (process.env.OPENAI_API_KEY) {
      try {
        // Create system prompt with current events context
        const currentEventsContext = providedEvents.length > 0 ? 
          `\n\nCurrent user's events:\n${providedEvents.map(e => 
            `- ${e.title} (${new Date(e.start).toLocaleString('pl-PL')}) ${e.location ? `w ${e.location}` : ''}`
          ).join('\n')}` : '\n\nUser has no events in their calendar.';
        
        const systemPrompt = `Jesteś inteligentnym asystentem kalendarza dla aplikacji CalendarPilot. Pomagasz użytkownikom w zarządzaniu czasem i planowaniu wydarzeń.

Obecne wydarzenia użytkownika:${currentEventsContext}

Twoje możliwości:
1. Odpowiadanie na pytania o kalendarz i wydarzenia
2. Tworzenie nowych wydarzeń i celów
3. Analiza harmonogramu użytkownika
4. Udzielanie porad dotyczących produktywności
5. Zarządzanie celami długoterminowymi

FUNKCJE DO WYKORZYSTANIA:
- Jeśli użytkownik chce utworzyć WYDARZENIE (słowa kluczowe: "dodaj", "stwórz", "zaplanuj", "spotkanie", "wydarzenie", "wizyta"), użyj funkcji create_event.
- Jeśli użytkownik chce utworzyć CEL (słowa kluczowe: "cel", "target", "chcę osiągnąć", "chcę się nauczyć", "chcę przeczytać", "plan na", "do końca miesiąca/tygodnia/roku"), użyj funkcji create_goal.

PRZYKŁADY:
- "Dodaj spotkanie jutro o 15:00" → create_event
- "Zaplanuj wizytę u lekarza" → create_event  
- "Chcę przeczytać 10 książek do końca roku" → create_goal
- "Mój cel to schudnąć 5 kg" → create_goal
- "Chcę się nauczyć programowania przez 20 godzin" → create_goal

Odpowiadaj w języku polskim, bądź pomocny i naturalny. Używaj emotikonów oszczędnie.

Aktualna data i czas: ${new Date().toLocaleString('pl-PL')}`;

        const messages = [
          { role: 'system', content: systemPrompt },
          ...recentMessages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
          { role: 'user', content: message }
        ];

        const functions = [
          {
            name: 'create_event',
            description: 'Create a new calendar event based on user request',
            parameters: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Event title' },
                description: { type: 'string', description: 'Event description' },
                location: { type: 'string', description: 'Event location' },
                startTime: { type: 'string', description: 'Start time in ISO format' },
                endTime: { type: 'string', description: 'End time in ISO format' },
                isAllDay: { type: 'boolean', description: 'Is this an all-day event' },
                priority: { 
                  type: 'string', 
                  enum: ['p1', 'p2', 'p3', 'p4', 'p5'],
                  description: 'Event priority (p1=highest, p5=lowest)' 
                },
                category: { type: 'string', description: 'Event category' }
              },
              required: ['title']
            }
          },
          {
            name: 'create_goal',
            description: 'Create a new goal based on user request for tracking progress towards objectives',
            parameters: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Goal title' },
                description: { type: 'string', description: 'Goal description' },
                target: { type: 'number', description: 'Target value to achieve' },
                current: { type: 'number', description: 'Current progress value', default: 0 },
                unit: { type: 'string', description: 'Unit of measurement (e.g., godziny, dni, strony, km)' },
                deadline: { type: 'string', description: 'Deadline in ISO format' },
                priority: { 
                  type: 'string', 
                  enum: ['p1', 'p2', 'p3', 'p4', 'p5'],
                  description: 'Goal priority (p1=highest, p5=lowest)' 
                },
                category: { type: 'string', description: 'Goal category (e.g., Edukacja, Zdrowie, Praca)' }
              },
              required: ['title', 'target', 'unit', 'deadline']
            }
          }
        ];

        const response = await openai.chat.completions.create({
          model: 'gpt-4',
          messages: messages as any,
          functions: functions,
          function_call: 'auto',
          temperature: 0.7,
          max_tokens: 500
        });

        const assistantMessage = response.choices[0]?.message;
        
        if (assistantMessage?.function_call) {
          const functionArgs = JSON.parse(assistantMessage.function_call.arguments);
          
          if (assistantMessage.function_call.name === 'create_event') {
            // Handle event creation
            responseContent = `Utworzyłem wydarzenie "${functionArgs.title}"${functionArgs.location ? ` w ${functionArgs.location}` : ''}. Możesz zobaczyć je w swoim kalendarzu.`;
            responseType = 'event_creation';
            responseMetadata = {
              confidence: 0.95,
              intent: 'create_event',
              eventData: {
                ...functionArgs,
                isEventCreation: true,
                startTime: functionArgs.startTime ? new Date(functionArgs.startTime) : null,
                endTime: functionArgs.endTime ? new Date(functionArgs.endTime) : null
              }
            };
          } else if (assistantMessage.function_call.name === 'create_goal') {
            // Handle goal creation  
            responseContent = `Utworzyłem cel "${functionArgs.title}" (${functionArgs.current}/${functionArgs.target} ${functionArgs.unit}). Można śledzić postępy w sekcji celów.`;
            responseType = 'goal_creation';
            responseMetadata = {
              confidence: 0.95,
              intent: 'create_goal',
              goalData: {
                ...functionArgs,
                isGoalCreation: true,
                deadline: functionArgs.deadline ? new Date(functionArgs.deadline) : null,
                current: functionArgs.current || 0
              }
            };
          }
        } else {
          // Regular chat response
          responseContent = assistantMessage?.content || 'Przepraszam, nie mogę przetworzyć tej wiadomości.';
          responseMetadata.intent = 'chat_response';
        }
        
      } catch (openaiError) {
        console.error('OpenAI error:', openaiError);
        
        // Fallback to simple rule-based responses
        let eventCreation = detectEventCreation(message, language);
        
        if (eventCreation && eventCreation.isEventCreation) {
          responseContent = language === 'pl' 
            ? `Utworzyłem wydarzenie "${eventCreation.title}"${eventCreation.location ? ` w ${eventCreation.location}` : ''}. Sprawdź swój kalendarz.`
            : `Created event "${eventCreation.title}"${eventCreation.location ? ` in ${eventCreation.location}` : ''}. Check your calendar.`;
          
          responseType = 'event_creation';
          responseMetadata = {
            confidence: 0.8,
            intent: 'create_event',
            eventData: eventCreation
          };
        } else {
          const { events, startDate, endDate, locale } = await analyzeQueryAndFetchEvents(userId, message, language, providedEvents);
          responseContent = generateResponse(events, message, language, locale, { startDate, endDate });
          responseMetadata.intent = 'calendar_query';
          responseMetadata.eventsFound = events.length;
        }
      }
    } else {
      // No OpenAI key - use simple rule-based responses
      let eventCreation = detectEventCreation(message, language);
      
      if (eventCreation && eventCreation.isEventCreation) {
        responseContent = language === 'pl' 
          ? `Utworzyłem wydarzenie "${eventCreation.title}"${eventCreation.location ? ` w ${eventCreation.location}` : ''}. Sprawdź swój kalendarz.`
          : `Created event "${eventCreation.title}"${eventCreation.location ? ` in ${eventCreation.location}` : ''}. Check your calendar.`;
        
        responseType = 'event_creation';
        responseMetadata = {
          confidence: 0.8,
          intent: 'create_event',
          eventData: eventCreation
        };
      } else {
        const { events, startDate, endDate, locale } = await analyzeQueryAndFetchEvents(userId, message, language, providedEvents);
        responseContent = generateResponse(events, message, language, locale, { startDate, endDate });
        responseMetadata.intent = 'calendar_query';
        responseMetadata.eventsFound = events.length;
      }
    }
    
    const response = {
      id: Date.now().toString(),
      content: responseContent,
      role: 'assistant',
      timestamp: new Date(),
      type: responseType,
      metadata: responseMetadata,
      conversationId
    };

    // Store assistant response in conversation memory
    conversation.push({ role: 'assistant', content: responseContent, timestamp: new Date() });
    console.log(`Added assistant response. Conversation now has ${conversation.length} messages`);
    
    // Keep only last 20 messages to prevent memory overflow
    if (conversation.length > 20) {
      conversation.splice(0, conversation.length - 20);
      console.log('Trimmed conversation to last 20 messages');
    }

    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process chat message',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    
    // Mock chat history
    const history = [
      {
        id: '1',
        content: 'Hello! How can I help you with your calendar today?',
        role: 'assistant',
        timestamp: new Date(Date.now() - 5 * 60 * 1000),
        type: 'text'
      },
      {
        id: '2',
        content: 'What do I have scheduled for tomorrow?',
        role: 'user',
        timestamp: new Date(Date.now() - 4 * 60 * 1000),
        type: 'text'
      },
      {
        id: '3',
        content: 'You have 3 meetings tomorrow: Team standup at 9 AM, client call at 2 PM, and project review at 4 PM.',
        role: 'assistant',
        timestamp: new Date(Date.now() - 3 * 60 * 1000),
        type: 'text'
      }
    ].slice(0, limit);

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve chat history',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.delete('/history', async (req, res) => {
  try {
    // Mock chat history clearing
    res.json({
      success: true,
      message: 'Chat history cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to clear chat history',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;