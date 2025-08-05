# CalendarPilot

A modern, AI-powered calendar application built with React 18, TypeScript, and Tailwind CSS.

## Features

- **Smart Calendar Management**: Month, week, day, and agenda views
- **AI-Powered Assistant**: Chat interface with intelligent suggestions
- **Priority-Based Event System**: P1-P5 priority levels with color coding
- **Drag & Drop Support**: Intuitive event management
- **Goal Tracking**: Progress monitoring and achievement tracking
- **Responsive Design**: Works seamlessly across all devices
- **Voice Input**: Speech-to-text for hands-free interaction
- **Smart Suggestions**: AI-driven schedule optimization

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Calendar Component**: React Big Calendar
- **Date Handling**: date-fns
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Forms**: React Hook Form
- **Drag & Drop**: React DND

## Priority System

- **P1 Critical** (Red): Urgent, high-impact tasks
- **P2 High** (Orange): Important tasks with deadlines
- **P3 Medium** (Yellow): Standard priority items
- **P4 Low** (Green): Nice-to-have tasks
- **P5 Optional** (Gray): Lowest priority items

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd CalendarPilot
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Project Structure

```
src/
├── components/
│   ├── Calendar/          # Calendar view components
│   ├── AIChat/           # AI chat interface
│   ├── SmartSuggestions/ # AI suggestions system
│   └── Dashboard/        # Dashboard widgets
├── hooks/                # Custom React hooks
├── services/            # API and storage services
├── store/               # Zustand state management
├── types/               # TypeScript type definitions
├── utils/               # Utility functions
└── App.tsx              # Main application component
```

## Key Components

### Calendar Views
- **CalendarView**: Main calendar container with view switching
- **EventCard**: Individual event display component
- **EventModal**: Event creation/editing modal
- **TimeGrid**: Custom time grid for day/week views

### AI Features
- **ChatWindow**: Collapsible AI chat interface
- **MessageList**: Chat message display with typing indicators
- **VoiceInput**: Speech-to-text input component
- **SuggestionButton**: AI suggestion trigger and display

### Dashboard
- **StatsWidget**: Calendar statistics and metrics
- **GoalProgress**: Goal tracking and progress visualization

## Customization

### Theme Configuration
The application uses a custom Tailwind CSS configuration with priority-based colors. Modify `tailwind.config.js` to customize the design system.

### Adding New Event Types
1. Update the `EVENT_CATEGORIES` in `src/utils/constants.ts`
2. Add corresponding styles in `src/index.css`
3. Update type definitions in `src/types/index.ts`

### Extending AI Features
1. Add new suggestion types to `SUGGESTION_TYPES` in constants
2. Implement handlers in the chat service
3. Update the suggestion modal component

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Roadmap

- [ ] Backend API integration
- [ ] Real-time collaboration
- [ ] Mobile app (React Native)
- [ ] Advanced AI features
- [ ] Integrations (Google Calendar, Outlook)
- [ ] Offline support
- [ ] Advanced analytics