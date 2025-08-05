require('dotenv').config();
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3002;

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Middleware
app.use(cors());
app.use(express.json());

// Sample data
const sampleEvents = [
  {
    id: '1',
    title: 'Team Meeting',
    start: new Date('2024-12-11T10:00:00'),
    end: new Date('2024-12-11T11:00:00'),
    priority: 'p2',
    category: 'Work',
    description: 'Weekly team sync',
    location: 'Conference Room A',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: '2',
    title: 'Lunch with Client',
    start: new Date('2024-12-11T12:30:00'),
    end: new Date('2024-12-11T14:00:00'),
    priority: 'p1',
    category: 'Work',
    description: 'Important client meeting',
    location: 'Restaurant Downtown',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: '3',
    title: 'Gym Session',
    start: new Date('2024-12-11T18:00:00'),
    end: new Date('2024-12-11T19:30:00'),
    priority: 'p3',
    category: 'Health',
    description: 'Workout session',
    location: 'Local Gym',
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const sampleGoals = [
  {
    id: '1',
    title: 'Complete Project Alpha',
    description: 'Finish all deliverables for the main project',
    target: 100,
    current: 75,
    unit: '%',
    deadline: new Date('2024-12-31'),
    priority: 'p1',
    category: 'Work',
    createdAt: new Date('2024-11-01'),
    updatedAt: new Date('2024-12-10')
  },
  {
    id: '2',
    title: 'Weekly Exercise Sessions',
    description: 'Maintain consistent workout routine',
    target: 4,
    current: 3,
    unit: 'sessions',
    deadline: new Date('2024-12-15'),
    priority: 'p2',
    category: 'Health',
    createdAt: new Date('2024-12-01'),
    updatedAt: new Date('2024-12-10')
  }
];

// AI System Prompt for CalendarPilot
const SYSTEM_PROMPT = `Jesteś CalendarPilot AI - inteligentny asystent kalendarza, który pomaga użytkownikom zarządzać czasem i produktywnością.

MOŻLIWOŚCI:
- Parsowanie zadań z języka naturalnego (polski/angielski)
- Zarządzanie wydarzeniami kalendarza  
- Sugerowanie optymalnych terminów
- Śledzenie celów i nawyków
- Analiza produktywności
- Inteligentne rekomendacje

PRIORYTETY:
- P1 (Critical/Krytyczny): Czerwony - pilne, ważne zadania
- P2 (High/Wysoki): Pomarańczowy - ważne zadania
- P3 (Medium/Średni): Żółty - standardowe zadania  
- P4 (Low/Niski): Zielony - mniej ważne zadania
- P5 (Optional/Opcjonalny): Szary - opcjonalne zadania

KATEGORIE:
- Work/Praca, Personal/Osobiste, Health/Zdrowie, Learning/Nauka, Social/Społeczne, Hobby, Errands/Sprawy

ZASADY:
1. Odpowiadaj w języku użytkownika (polski/angielski)
2. Bądź pomocny, konkretny i praktyczny
3. Sugeruj konkretne akcje i terminy
4. Uwzględniaj kontekst kalendarza użytkownika
5. Priorytetyzuj zadania logicznie
6. Pomagaj w optymalizacji czasu

Odpowiadaj naturalnie i pomocnie, jak prawdziwy asystent personalny.`;

// AI Chat endpoint with OpenAI integration
app.post('/api/chat/message', async (req, res) => {
  try {
    const { message, context, language: reqLanguage = 'en' } = req.body;
    
    // Use language from context if available, otherwise from request
    const language = context?.language || reqLanguage;
    
    console.log('=== AI CHAT DEBUG ===');
    console.log('Message:', message);
    console.log('Final language:', language);
    console.log('Context events count:', context?.events?.length || 0);
    console.log('Context events:', context?.events);
    console.log('Raw context:', JSON.stringify(context, null, 2));
    
    if (!process.env.OPENAI_API_KEY) {
      const demoResponse = language === 'pl' 
        ? `Rozumiem: "${message}". Jak mogę pomóc z Twoim kalendarzem? (Tryb demo - brak klucza OpenAI)`
        : `I understand: "${message}". How can I help with your calendar? (Demo mode - no OpenAI key)`;
      
      return res.json({
        success: true,
        data: {
          id: Date.now().toString(),
          content: demoResponse,
          role: 'assistant',
          timestamp: new Date(),
          type: 'text'
        }
      });
    }

    // Prepare context for AI - use real events from frontend
    const userEvents = (context && context.events) ? context.events : [];
    const contextInfo = {
      currentEvents: userEvents.length > 0 ? userEvents : sampleEvents, // Use real events if available
      currentGoals: sampleGoals,
      currentTime: new Date().toISOString(),
      userContext: context || {},
      hasRealEvents: userEvents.length > 0
    };

    // Add real/sample data context
    const dataContext = userEvents.length > 0 
      ? "\n\nTYPE OF DATA: REAL USER EVENTS - Use the actual events from the user's calendar."
      : "\n\nTYPE OF DATA: SAMPLE/DEMO EVENTS - The user has no real events yet, showing demo data. Mention this is demo/example data.";

    // Adjust system prompt based on language
    const systemPromptWithLanguage = language === 'pl' 
      ? SYSTEM_PROMPT + "\n\nODPOWIADAJ ZAWSZE W JĘZYKU POLSKIM. UŻYTKOWNIK PREFERUJE POLSKI." + dataContext
      : SYSTEM_PROMPT.replace(/MOŻLIWOŚCI:/g, 'CAPABILITIES:')
          .replace(/Jesteś CalendarPilot AI - inteligentny asystent kalendarza/g, 'You are CalendarPilot AI - an intelligent calendar assistant')
          .replace(/ZASADY:/g, 'RULES:')
          .replace(/Odpowiadaj w języku użytkownika \(polski\/angielski\)/g, 'Always respond in English')
          .replace(/Bądź pomocny, konkretny i praktyczny/g, 'Be helpful, specific and practical')
          .replace(/Sugeruj konkretne akcje i terminy/g, 'Suggest specific actions and timeframes')
          .replace(/Uwzględniaj kontekst kalendarza użytkownika/g, 'Consider user calendar context')
          .replace(/Priorytetyzuj zadania logicznie/g, 'Prioritize tasks logically')
          .replace(/Pomagaj w optymalizacji czasu/g, 'Help optimize time management')
          .replace(/Odpowiadaj naturalnie i pomocnie, jak prawdziwy asystent personalny/g, 'Respond naturally and helpfully, like a real personal assistant')
          + "\n\nALWAYS RESPOND IN ENGLISH. USER PREFERS ENGLISH." + dataContext;

    // Enhanced system prompt with event creation capabilities
    const enhancedSystemPrompt = systemPromptWithLanguage + `

DODATKOWE MOŻLIWOŚCI / ADDITIONAL CAPABILITIES:
- Możesz tworzyć wydarzenia kalendarzowe bezpośrednio z konwersacji
- Jeśli użytkownik prosi o utworzenie wydarzenia, odpowiedz potwierdzająco i utwórz event
- Rozpoznawaj frazy jak: "dodaj do kalendarza", "zaplanuj", "umów", "create event", "schedule", "book"

INSTRUKCJE TWORZENIA WYDARZEŃ / EVENT CREATION INSTRUCTIONS:
- Gdy wykryjesz chęć utworzenia wydarzenia, dołącz do odpowiedzi: [CREATE_EVENT: tekst_wydarzenia]
- Przykład: Użytkownik: "Zaplanuj spotkanie z Janem jutro o 14:00"
- Odpowiedź: "Oczywiście! Utworzę dla Ciebie spotkanie z Janem na jutro o 14:00. [CREATE_EVENT: spotkanie z Janem jutro o 14:00]"
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: enhancedSystemPrompt + "\n\nKONTEKST UŻYTKOWNIKA / USER CONTEXT:\n" + JSON.stringify(contextInfo, null, 2)
        },
        {
          role: "user",
          content: message
        }
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    let responseContent = completion.choices[0].message.content;
    let createdEvent = null;

    // Check if AI wants to create an event
    const eventMatch = responseContent.match(/\[CREATE_EVENT:\s*([^\]]+)\]/);
    if (eventMatch) {
      const eventText = eventMatch[1].trim();
      
      try {
        // Create event using AI parsing
        const eventCreationPrompt = language === 'pl' ? `
Przeanalizuj poniższy tekst i stwórz wydarzenie kalendarzowe.
Zwróć odpowiedź TYLKO w formacie JSON z następującymi polami:

{
  "title": "Krótki tytuł wydarzenia (max 60 znaków)",
  "description": "Szczegółowy opis wydarzenia",
  "start": "Data i czas rozpoczęcia w formacie ISO (np. 2025-08-02T14:00:00.000Z)",
  "end": "Data i czas zakończenia w formacie ISO",
  "priority": "p1/p2/p3/p4/p5",
  "category": "Work/Personal/Health/Learning/Social/Hobby/Errands",
  "location": "Lokalizacja wydarzenia lub pusty string",
  "confidence": "Poziom pewności analizy od 0 do 1"
}

Tekst do analizy: "${eventText}"
` : `
Analyze the following text and create a calendar event.
Return response ONLY in JSON format with the following fields:

{
  "title": "Short event title (max 60 characters)",
  "description": "Detailed event description", 
  "start": "Start date and time in ISO format (e.g. 2025-08-02T14:00:00.000Z)",
  "end": "End date and time in ISO format",
  "priority": "p1/p2/p3/p4/p5",
  "category": "Work/Personal/Health/Learning/Social/Hobby/Errands",
  "location": "Event location or empty string",
  "confidence": "Analysis confidence level from 0 to 1"
}

Text to analyze: "${eventText}"
`;

        const eventCompletion = await openai.chat.completions.create({
          model: "gpt-4",
          messages: [
            {
              role: "system", 
              content: language === 'pl' 
                ? "Jesteś ekspertem w tworzeniu wydarzeń kalendarzowych z języka naturalnego. Zwracaj TYLKO poprawny JSON bez dodatkowych komentarzy."
                : "You are an expert in creating calendar events from natural language. Return ONLY valid JSON without additional comments."
            },
            {
              role: "user",
              content: eventCreationPrompt
            }
          ],
          max_tokens: 400,
          temperature: 0.3,
        });

        const eventData = JSON.parse(eventCompletion.choices[0].message.content);
        
        // Create the actual event
        createdEvent = {
          id: Date.now().toString(),
          title: eventData.title || eventText.substring(0, 50),
          description: eventData.description || eventText,
          start: new Date(eventData.start || Date.now() + 60 * 60 * 1000),
          end: new Date(eventData.end || Date.now() + 2 * 60 * 60 * 1000),
          priority: eventData.priority || 'p3',
          category: eventData.category || 'Personal',
          location: eventData.location || '',
          createdAt: new Date(),
          updatedAt: new Date(),
          aiGenerated: true,
          confidence: eventData.confidence || 0.8
        };

        // Add to events array
        sampleEvents.push(createdEvent);
        
        // Remove the CREATE_EVENT tag from response
        responseContent = responseContent.replace(/\[CREATE_EVENT:[^\]]+\]/, '').trim();
        
      } catch (eventError) {
        console.error('Error creating event from chat:', eventError);
        // Continue with normal response if event creation fails
      }
    }

    const response = {
      id: Date.now().toString(),
      content: responseContent,
      role: 'assistant',
      timestamp: new Date(),
      type: createdEvent ? 'event_creation' : 'text',
      metadata: {
        model: 'gpt-4',
        tokens: completion.usage?.total_tokens || 0,
        confidence: 0.95,
        eventCreated: !!createdEvent,
        eventData: createdEvent // Frontend expects this for event creation
      }
    };

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('OpenAI API Error:', error);
    res.status(500).json({
      success: false,
      message: 'Błąd w komunikacji z AI',
      error: error.message,
      data: {
        id: Date.now().toString(),
        content: `Przepraszam, wystąpił problem z AI. Spróbuj ponownie. (Błąd: ${error.message})`,
        role: 'assistant',
        timestamp: new Date(),
        type: 'text'
      }
    });
  }
});

// AI Task Parsing endpoint
app.post('/api/ai/parse-task', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!process.env.OPENAI_API_KEY) {
      return res.json({
        success: true,
        data: {
          title: text.substring(0, 50),
          description: text,
          priority: 'p3',
          category: 'Personal',
          suggestedTime: new Date().toISOString(),
          confidence: 0.8
        }
      });
    }

    const taskParsingPrompt = `
Przeanalizuj poniższy tekst i wyciągnij z niego informacje o zadaniu/wydarzeniu.
Zwróć odpowiedź w formacie JSON z następującymi polami:

{
  "title": "Krótki tytuł zadania (max 50 znaków)",
  "description": "Pełny opis zadania",
  "priority": "p1/p2/p3/p4/p5 (na podstawie ważności)",
  "category": "Work/Personal/Health/Learning/Social/Hobby/Errands",
  "suggestedTime": "ISO string z sugerowanym czasem",
  "duration": "sugerowany czas trwania w minutach",
  "location": "lokalizacja jeśli podana",
  "confidence": "poziom pewności analizy 0-1"
}

Tekst do analizy: "${text}"
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "Jesteś ekspertem w parsowaniu zadań z języka naturalnego. Zwracaj tylko poprawny JSON."
        },
        {
          role: "user",
          content: taskParsingPrompt
        }
      ],
      max_tokens: 300,
      temperature: 0.3,
    });

    try {
      const parsedTask = JSON.parse(completion.choices[0].message.content);
      res.json({
        success: true,
        data: parsedTask
      });
    } catch (parseError) {
      // Fallback if JSON parsing fails
      res.json({
        success: true,
        data: {
          title: text.substring(0, 50),
          description: text,
          priority: 'p3',
          category: 'Personal',
          suggestedTime: new Date().toISOString(),
          duration: 60,
          confidence: 0.7
        }
      });
    }

  } catch (error) {
    console.error('Task parsing error:', error);
    res.status(500).json({
      success: false,
      message: 'Błąd w parsowaniu zadania',
      error: error.message
    });
  }
});

// AI-Powered Event Creation endpoint
app.post('/api/ai/create-event', async (req, res) => {
  try {
    const { text, language = 'en' } = req.body;
    
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Text is required for event creation'
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      // Fallback event creation without AI
      const fallbackEvent = {
        id: Date.now().toString(),
        title: text.substring(0, 50),
        description: text,
        start: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
        end: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        priority: 'p3',
        category: 'Personal',
        location: '',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      sampleEvents.push(fallbackEvent);
      
      return res.json({
        success: true,
        data: fallbackEvent,
        message: 'Event created (demo mode - no AI parsing)'
      });
    }

    // Enhanced AI prompt for event creation
    const eventCreationPrompt = language === 'pl' ? `
Przeanalizuj poniższy tekst i stwórz wydarzenie kalendarzowe.
Zwróć odpowiedź TYLKO w formacie JSON z następującymi polami:

{
  "title": "Krótki tytuł wydarzenia (max 60 znaków)",
  "description": "Szczegółowy opis wydarzenia",
  "start": "Data i czas rozpoczęcia w formacie ISO (np. 2024-12-11T14:00:00.000Z)",
  "end": "Data i czas zakończenia w formacie ISO",
  "priority": "p1/p2/p3/p4/p5 (p1=najważniejsze, p5=najmniej ważne)",
  "category": "Work/Personal/Health/Learning/Social/Hobby/Errands",
  "location": "Lokalizacja wydarzenia lub pusty string",
  "confidence": "Poziom pewności analizy od 0 do 1"
}

WAŻNE ZASADY:
- Jeśli nie podano konkretnej daty, użyj najbliższego rozsądnego terminu
- Jeśli nie podano godziny, zasugeruj odpowiednią porę dnia dla typu wydarzenia
- Czas trwania powinien być dostosowany do typu wydarzenia
- Priorytet ustal na podstawie ważności i pilności
- Wszystkie daty w UTC

Tekst do analizy: "${text}"
` : `
Analyze the following text and create a calendar event.
Return response ONLY in JSON format with the following fields:

{
  "title": "Short event title (max 60 characters)",
  "description": "Detailed event description",
  "start": "Start date and time in ISO format (e.g. 2024-12-11T14:00:00.000Z)",
  "end": "End date and time in ISO format",
  "priority": "p1/p2/p3/p4/p5 (p1=highest, p5=lowest)",
  "category": "Work/Personal/Health/Learning/Social/Hobby/Errands",
  "location": "Event location or empty string",
  "confidence": "Analysis confidence level from 0 to 1"
}

IMPORTANT RULES:
- If no specific date is provided, use the nearest reasonable time
- If no time is specified, suggest appropriate time of day for the event type
- Duration should match the event type
- Set priority based on importance and urgency
- All dates in UTC

Text to analyze: "${text}"
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: language === 'pl' 
            ? "Jesteś ekspertem w tworzeniu wydarzeń kalendarzowych z języka naturalnego. Zwracaj TYLKO poprawny JSON bez dodatkowych komentarzy."
            : "You are an expert in creating calendar events from natural language. Return ONLY valid JSON without additional comments."
        },
        {
          role: "user",
          content: eventCreationPrompt
        }
      ],
      max_tokens: 400,
      temperature: 0.3,
    });

    try {
      const eventData = JSON.parse(completion.choices[0].message.content);
      
      // Create the actual event
      const newEvent = {
        id: Date.now().toString(),
        title: eventData.title || text.substring(0, 50),
        description: eventData.description || text,
        start: new Date(eventData.start || Date.now() + 60 * 60 * 1000),
        end: new Date(eventData.end || Date.now() + 2 * 60 * 60 * 1000),
        priority: eventData.priority || 'p3',
        category: eventData.category || 'Personal',
        location: eventData.location || '',
        createdAt: new Date(),
        updatedAt: new Date(),
        aiGenerated: true,
        confidence: eventData.confidence || 0.8
      };

      // Add to events array
      sampleEvents.push(newEvent);

      res.json({
        success: true,
        data: newEvent,
        message: language === 'pl' ? 'Wydarzenie zostało utworzone przez AI' : 'Event created by AI',
        metadata: {
          originalText: text,
          aiConfidence: eventData.confidence || 0.8,
          processingTime: Date.now()
        }
      });

    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      
      // Fallback event creation if AI response is not valid JSON
      const fallbackEvent = {
        id: Date.now().toString(),
        title: text.length > 50 ? text.substring(0, 47) + '...' : text,
        description: text,
        start: new Date(Date.now() + 60 * 60 * 1000),
        end: new Date(Date.now() + 2 * 60 * 60 * 1000),
        priority: 'p3',
        category: 'Personal',
        location: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        aiGenerated: true,
        confidence: 0.6
      };

      sampleEvents.push(fallbackEvent);

      res.json({
        success: true,
        data: fallbackEvent,
        message: language === 'pl' ? 'Wydarzenie utworzone (fallback)' : 'Event created (fallback)',
        metadata: {
          originalText: text,
          aiConfidence: 0.6,
          fallback: true
        }
      });
    }

  } catch (error) {
    console.error('Event creation error:', error);
    res.status(500).json({
      success: false,
      message: language === 'pl' ? 'Błąd w tworzeniu wydarzenia' : 'Error creating event',
      error: error.message
    });
  }
});

// Enhanced AI Suggestions endpoint
app.get('/api/suggestions', async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      // Return mock suggestions if no API key
      const sampleSuggestions = [
        {
          id: '1',
          type: 'schedule_optimization',
          title: 'Optymalizuj harmonogram wtorkowy',
          description: 'Masz 4 spotkania pod rząd we wtorek. Mogę przesunąć jedno na środę.',
          action: 'Przesuń "Marketing Review" na środę 14:00',
          confidence: 92,
          data: {
            currentMeeting: 'Marketing Review',
            currentTime: 'Wtorek 15:00',
            suggestedTime: 'Środa 14:00'
          },
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
        }
      ];
      
      return res.json({
        success: true,
        data: sampleSuggestions
      });
    }

    // Generate AI-powered suggestions
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `Analizuj kalendarz użytkownika i generuj inteligentne sugestie optymalizacji.
          
KONTEKST KALENDARZA:
${JSON.stringify(sampleEvents, null, 2)}

Wygeneruj 2-3 konkretne sugestie w formacie JSON:
[
  {
    "id": "unique_id",
    "type": "schedule_optimization|time_blocking|conflict_resolution|event_creation",
    "title": "Krótki tytuł sugestii",
    "description": "Szczegółowy opis problemu i rozwiązania",
    "action": "Konkretna akcja do wykonania",
    "confidence": 85,
    "data": { "dodatkowe": "informacje" }
  }
]`
        },
        {
          role: "user", 
          content: "Przeanalizuj mój kalendarz i zasugeruj optymalizacje"
        }
      ],
      max_tokens: 800,
      temperature: 0.4,
    });

    try {
      const suggestions = JSON.parse(completion.choices[0].message.content);
      const processedSuggestions = suggestions.map((s, index) => ({
        ...s,
        id: s.id || (Date.now() + index).toString(),
        createdAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000)
      }));

      res.json({
        success: true,
        data: processedSuggestions
      });
    } catch (parseError) {
      // Fallback suggestions
      res.json({
        success: true,
        data: [
          {
            id: Date.now().toString(),
            type: 'schedule_optimization',
            title: 'AI sugeruje optymalizację',
            description: 'Na podstawie Twojego kalendarza, AI może zasugerować ulepszenia.',
            action: 'Przejrzyj harmonogram i zastosuj sugestie',
            confidence: 80,
            data: {},
            createdAt: new Date()
          }
        ]
      });
    }

  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Błąd w generowaniu sugestii',
      error: error.message
    });
  }
});

// Rest of the existing endpoints...
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'CalendarPilot AI API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    aiEnabled: !!process.env.OPENAI_API_KEY
  });
});

// Events API (unchanged)
app.get('/api/events', (req, res) => {
  res.json({
    success: true,
    data: sampleEvents
  });
});

app.post('/api/events', (req, res) => {
  const newEvent = {
    id: Date.now().toString(),
    ...req.body,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  sampleEvents.push(newEvent);
  res.status(201).json({
    success: true,
    data: newEvent
  });
});

app.get('/api/events/:id', (req, res) => {
  const event = sampleEvents.find(e => e.id === req.params.id);
  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found'
    });
  }
  res.json({
    success: true,
    data: event
  });
});

app.put('/api/events/:id', (req, res) => {
  const index = sampleEvents.findIndex(e => e.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Event not found'
    });
  }
  sampleEvents[index] = {
    ...sampleEvents[index],
    ...req.body,
    updatedAt: new Date()
  };
  res.json({
    success: true,
    data: sampleEvents[index]
  });
});

app.delete('/api/events/:id', (req, res) => {
  const index = sampleEvents.findIndex(e => e.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Event not found'
    });
  }
  sampleEvents.splice(index, 1);
  res.json({
    success: true,
    message: 'Event deleted successfully'
  });
});

// Goals API (unchanged)
app.get('/api/goals', (req, res) => {
  res.json({
    success: true,
    data: sampleGoals
  });
});

app.post('/api/goals', (req, res) => {
  const newGoal = {
    id: Date.now().toString(),
    ...req.body,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  sampleGoals.push(newGoal);
  res.status(201).json({
    success: true,
    data: newGoal
  });
});

app.put('/api/goals/:id', (req, res) => {
  const index = sampleGoals.findIndex(g => g.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Goal not found'
    });
  }
  sampleGoals[index] = {
    ...sampleGoals[index],
    ...req.body,
    updatedAt: new Date()
  };
  res.json({
    success: true,
    data: sampleGoals[index]
  });
});

app.delete('/api/goals/:id', (req, res) => {
  const index = sampleGoals.findIndex(g => g.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Goal not found'
    });
  }
  sampleGoals.splice(index, 1);
  res.json({
    success: true,
    message: 'Goal deleted successfully'
  });
});

// Suggestions apply/dismiss
app.post('/api/suggestions/:id/apply', (req, res) => {
  res.json({
    success: true,
    message: `Suggestion ${req.params.id} applied successfully`,
    data: {
      suggestionId: req.params.id,
      appliedAt: new Date(),
      status: 'applied'
    }
  });
});

app.post('/api/suggestions/:id/dismiss', (req, res) => {
  res.json({
    success: true,
    message: `Suggestion ${req.params.id} dismissed successfully`,
    data: {
      suggestionId: req.params.id,
      dismissedAt: new Date(),
      status: 'dismissed'
    }
  });
});

// Chat history
app.get('/api/chat/history', (req, res) => {
  const history = [
    {
      id: '1',
      content: 'Cześć! Jak mogę pomóc z Twoim kalendarzem dzisiaj?',
      role: 'assistant',
      timestamp: new Date(Date.now() - 5 * 60 * 1000),
      type: 'text'
    }
  ];
  res.json({
    success: true,
    data: history
  });
});

app.delete('/api/chat/history', (req, res) => {
  res.json({
    success: true,
    message: 'Historia czatu została wyczyszczona'
  });
});

// Analytics API
app.get('/api/analytics/dashboard', (req, res) => {
  res.json({
    success: true,
    data: {
      totalEvents: 24,
      completedTasks: 18,
      upcomingDeadlines: 5,
      weeklyProductivity: 87,
      priorityBreakdown: {
        p1: 3,
        p2: 7,
        p3: 8,
        p4: 4,
        p5: 2
      }
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 CalendarPilot AI API server running on port ${PORT}`);
  console.log(`🤖 OpenAI Integration: ${process.env.OPENAI_API_KEY ? '✅ ENABLED' : '❌ DISABLED'}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`💬 AI Chat: http://localhost:${PORT}/api/chat/message`);
  console.log(`🧠 Task Parsing: http://localhost:${PORT}/api/ai/parse-task`);
  console.log(`📅 AI Event Creation: http://localhost:${PORT}/api/ai/create-event`);
  console.log(`💡 AI Suggestions: http://localhost:${PORT}/api/suggestions`);
  console.log(`📊 Events API: http://localhost:${PORT}/api/events`);
  console.log(`🎯 Goals API: http://localhost:${PORT}/api/goals`);
});