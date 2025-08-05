const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3002;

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

const sampleSuggestions = [
  {
    id: '1',
    type: 'schedule_optimization',
    title: 'Optimize Tuesday Schedule',
    description: 'You have 4 back-to-back meetings on Tuesday. I can reschedule one to Wednesday to give you breathing room.',
    action: 'Reschedule "Marketing Review" to Wednesday 2:00 PM',
    confidence: 92,
    data: {
      currentMeeting: 'Marketing Review',
      currentTime: 'Tuesday 3:00 PM',
      suggestedTime: 'Wednesday 2:00 PM',
      impact: 'Adds 30-minute buffer between meetings'
    },
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
  },
  {
    id: '2',
    type: 'time_blocking',
    title: 'Schedule Focus Time',
    description: 'Based on your productivity patterns, you work best on deep tasks between 9-11 AM. I can block this time for focused work.',
    action: 'Block 9:00-11:00 AM daily for focused work',
    confidence: 88,
    data: {
      timeSlot: '9:00-11:00 AM',
      frequency: 'Daily',
      productivity: 'Peak focus hours based on your patterns'
    },
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000)
  }
];

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'CalendarPilot API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Events API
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

// Goals API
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

// Suggestions API
app.get('/api/suggestions', (req, res) => {
  res.json({
    success: true,
    data: sampleSuggestions
  });
});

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

// Function to detect event creation commands
const detectEventCreation = (message, language = 'pl') => {
  const query = message.toLowerCase();
  const isPolish = language === 'pl';
  
  console.log('DetectEventCreation called with message:', message);
  console.log('Query (lowercase):', query);
  console.log('Language:', language);
  
  // Polish patterns - including "spotkanie z" which implies scheduling
  const createPatterns = [
    'dodaj', 'utworz', 'zaplanuj', 'dodać', 'utwórz', 'zaplanować',
    'stwórz', 'stworz', 'zapisz', 'umów', 'umow', 'spotkanie z', 'ustaw'
  ];
  
  // English patterns
  const createPatternsEn = [
    'add', 'create', 'schedule', 'plan', 'book', 'set up', 'make', 'meeting with'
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
  const eventDetails = {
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
    baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + 1);
  } else if (query.includes('dziś') || query.includes('today')) {
    baseDate = new Date();
  } else {
    // Default to tomorrow if no time specified
    baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + 1);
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
    if (eventDetails.isAllDay) {
      eventDetails.startTime = new Date(baseDate);
      eventDetails.startTime.setHours(0, 0, 0, 0);
      eventDetails.endTime = new Date(baseDate);
      eventDetails.endTime.setHours(23, 59, 59, 999);
    } else {
      eventDetails.startTime = baseDate;
      eventDetails.endTime = new Date(baseDate.getTime() + 60 * 60 * 1000); // 1 hour default
    }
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
  
  console.log('Detected event details:', eventDetails);
  return eventDetails;
};

// Function to analyze calendar queries
const analyzeCalendarQuery = (message, language = 'pl', events = []) => {
  const query = message.toLowerCase();
  const isPolish = language === 'pl';
  
  console.log('Analyzing calendar query:', query);
  
  // Date patterns
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  let targetDate = null;
  let dateText = '';
  
  if (query.includes('jutro') || query.includes('tomorrow')) {
    targetDate = tomorrow;
    dateText = isPolish ? 'jutro' : 'tomorrow';
  } else if (query.includes('dziś') || query.includes('dzisiaj') || query.includes('today')) {
    targetDate = today;
    dateText = isPolish ? 'dzisiaj' : 'today';
  } else if (query.includes('co mam') || query.includes('what do i have') || query.includes('whats on')) {
    // General query - assume they mean today
    targetDate = today;
    dateText = isPolish ? 'dzisiaj' : 'today';
  }
  
  if (!targetDate) return null;
  
  // Filter events for the target date
  const dayEvents = events.filter(event => {
    const eventDate = new Date(event.start || event.startTime);
    return eventDate.toDateString() === targetDate.toDateString();
  });
  
  console.log(`Found ${dayEvents.length} events for ${dateText}`);
  
  if (dayEvents.length === 0) {
    return {
      intent: 'calendar_query',
      message: isPolish 
        ? `Nie masz żadnych wydarzeń zaplanowanych na ${dateText}.`
        : `You don't have any events scheduled for ${dateText}.`
    };
  }
  
  const eventsList = dayEvents.map(event => {
    const startTime = new Date(event.start || event.startTime);
    const endTime = new Date(event.end || event.endTime);
    const timeStr = event.isAllDay 
      ? (isPolish ? 'cały dzień' : 'all day')
      : `${startTime.toLocaleTimeString(isPolish ? 'pl-PL' : 'en-US', {hour: '2-digit', minute: '2-digit'})} - ${endTime.toLocaleTimeString(isPolish ? 'pl-PL' : 'en-US', {hour: '2-digit', minute: '2-digit'})}`;
    
    return `• ${event.title} (${timeStr})${event.location ? ` - ${event.location}` : ''}`;
  }).join('\n');
  
  return {
    intent: 'calendar_query',
    message: isPolish 
      ? `Oto co masz zaplanowane na ${dateText}:\n\n${eventsList}`
      : `Here's what you have scheduled for ${dateText}:\n\n${eventsList}`
  };
};

// Chat API
app.post('/api/chat/message', (req, res) => {
  const { message, context } = req.body;
  const language = context?.language || 'pl';
  const events = context?.events || [];
  
  console.log('Chat request received:', { message, context });
  
  // Check if this is an event creation command
  let eventCreation = detectEventCreation(message, language);
  
  let responseContent = '';
  let responseType = 'text';
  let responseMetadata = { confidence: 0.95 };
  
  if (eventCreation && eventCreation.isEventCreation) {
    // This is an event creation request
    responseContent = language === 'pl' 
      ? `Dodano wydarzenie "${eventCreation.title}" ${eventCreation.location ? `w ${eventCreation.location}` : ''} ${eventCreation.isAllDay ? 'na cały dzień' : `na ${eventCreation.startTime.toLocaleTimeString('pl-PL', {hour: '2-digit', minute: '2-digit'})} - ${eventCreation.endTime.toLocaleTimeString('pl-PL', {hour: '2-digit', minute: '2-digit'})}`}. Priorytet: ${eventCreation.priority === 'p1' ? 'P1 (krytyczny)' : eventCreation.priority === 'p4' ? 'P4 (niski)' : 'P3 (średni)'}.`
      : `Added event "${eventCreation.title}" ${eventCreation.location ? `at ${eventCreation.location}` : ''} ${eventCreation.isAllDay ? 'for the whole day' : `from ${eventCreation.startTime.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})} to ${eventCreation.endTime.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}`}. Priority: ${eventCreation.priority === 'p1' ? 'P1 (critical)' : eventCreation.priority === 'p4' ? 'P4 (low)' : 'P3 (medium)'}.`;
    
    responseType = 'event_creation';
    responseMetadata = {
      confidence: 0.95,
      intent: 'create_event',
      eventData: eventCreation
    };
  } else {
    // Check if this is a calendar query
    const calendarQuery = analyzeCalendarQuery(message, language, events);
    
    if (calendarQuery) {
      responseContent = calendarQuery.message;
      responseMetadata.intent = calendarQuery.intent;
    } else {
      // Regular response
      responseContent = language === 'pl' 
        ? `Mogę pomóc Ci z kalendarzem! Spróbuj powiedzieć:\n• "co mam jutro?" - zobacz nadchodzące wydarzenia\n• "dodaj spotkanie jutro o 15:00" - utwórz nowe wydarzenie\n• "zaplanuj..." - zaplanuj coś nowego`
        : `I can help you with your calendar! Try saying:\n• "what do I have tomorrow?" - see upcoming events\n• "add meeting tomorrow at 3pm" - create new event\n• "schedule..." - plan something new`;
      responseMetadata.intent = 'help';
    }
  }
  
  console.log('Sending response:', { responseType, eventCreation });
  
  res.json({
    success: true,
    data: {
      id: Date.now().toString(),
      content: responseContent,
      role: 'assistant',
      timestamp: new Date(),
      type: responseType,
      metadata: responseMetadata
    }
  });
});

app.get('/api/chat/history', (req, res) => {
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
    message: 'Chat history cleared successfully'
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
  console.log(`🚀 CalendarPilot API server running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📅 Events: http://localhost:${PORT}/api/events`);
  console.log(`🎯 Goals: http://localhost:${PORT}/api/goals`);
  console.log(`💡 Suggestions: http://localhost:${PORT}/api/suggestions`);
  console.log(`💬 Chat: http://localhost:${PORT}/api/chat`);
});