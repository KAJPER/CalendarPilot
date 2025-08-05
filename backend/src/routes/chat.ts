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
    const recentMessages = conversation.slice(-4); // Last 4 messages for context
    
    // Check if this is an event creation command or confirmation
    let eventCreation = detectEventCreation(message, language);
    
    // Check if user is confirming previous event creation request
    const isConfirmation = ['tak', 'yes', 'dodaj', 'add', 'potwierdz', 'confirm'].some(word => 
      message.toLowerCase().includes(word)
    );
    
    // If it's a confirmation, try to extract event details from conversation history
    if (isConfirmation && !eventCreation && recentMessages.length > 0) {
      console.log('User confirming, checking conversation history...');
      console.log('Recent messages:', recentMessages);
      
      // Look for event details in previous assistant messages
      const lastAssistantMessage = recentMessages.filter(m => m.role === 'assistant').pop();
      console.log('Last assistant message:', lastAssistantMessage);
      
      if (lastAssistantMessage && (lastAssistantMessage.content.includes('spotkanie') || lastAssistantMessage.content.includes('wydarzenia'))) {
        // Extract event details from the conversation context
        const conversationText = recentMessages.map(m => m.content).join(' ').toLowerCase();
        console.log('Conversation text for parsing:', conversationText);
        
        eventCreation = detectEventCreation(conversationText, language);
        console.log('Extracted event creation from history:', eventCreation);
        
        if (eventCreation) {
          eventCreation.isEventCreation = true;
        }
      }
    }
    
    let responseContent = '';
    let responseType = 'text';
    let responseMetadata: any = { confidence: 0.95 };
    
    if (eventCreation && eventCreation.isEventCreation) {
      // This is a mock implementation since we can't actually access the database without auth
      // In the frontend, we'll handle this with localStorage
      responseContent = language === 'pl' 
        ? `Dodano wydarzenie "${eventCreation.title}" ${eventCreation.location ? `w ${eventCreation.location}` : ''} ${eventCreation.isAllDay ? 'na cały dzień' : ''}. Wydarzenie ma priorytet ${eventCreation.priority === 'p4' ? 'niski' : eventCreation.priority === 'p1' ? 'wysoki' : 'średni'}.`
        : `Added event "${eventCreation.title}" ${eventCreation.location ? `in ${eventCreation.location}` : ''} ${eventCreation.isAllDay ? 'for the whole day' : ''}. Event has ${eventCreation.priority === 'p4' ? 'low' : eventCreation.priority === 'p1' ? 'high' : 'medium'} priority.`;
      
      responseType = 'event_creation';
      responseMetadata = {
        confidence: 0.95,
        intent: 'create_event',
        eventData: eventCreation
      };
    } else {
      // Regular query handling - pass events from frontend context
      const providedEvents = context?.events || [];
      const { events, startDate, endDate, locale } = await analyzeQueryAndFetchEvents(userId, message, language, providedEvents);
      responseContent = generateResponse(events, message, language, locale, { startDate, endDate });
      responseMetadata.intent = 'calendar_query';
      responseMetadata.eventsFound = events.length;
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