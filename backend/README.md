# CalendarPilot Backend API

A production-ready Node.js backend API for CalendarPilot - an AI-powered calendar and productivity application built with Express.js, TypeScript, PostgreSQL, and OpenAI integration.

## 🚀 Features

- **Authentication & Authorization**: JWT-based authentication with secure password hashing
- **Event Management**: Complete CRUD operations for calendar events with recurring event support
- **Category Management**: Organize events with customizable categories
- **AI-Powered Features**: 
  - Natural language task parsing
  - Productivity insights generation
  - Smart event suggestions
  - Meeting agenda generation
- **Analytics & Habit Tracking**: Comprehensive productivity metrics and habit analytics
- **Security**: Rate limiting, CORS, Helmet security headers, input validation
- **Database**: PostgreSQL with Prisma ORM for type-safe database operations
- **Logging**: Structured logging with Winston
- **Error Handling**: Comprehensive error handling with detailed error responses

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with bcrypt password hashing
- **AI Integration**: OpenAI GPT-4 for intelligent features
- **Validation**: Joi for request validation
- **Security**: Helmet, CORS, rate limiting
- **Logging**: Winston for structured logging
- **Development**: ESLint, TypeScript, tsx for hot reloading

## 📦 Installation

### Prerequisites

- Node.js 18 or higher
- PostgreSQL 13 or higher
- npm or yarn

### Quick Setup

1. **Clone and navigate to the backend directory**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your configuration:
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `JWT_SECRET`: A secure secret for JWT token signing
   - `OPENAI_API_KEY`: Your OpenAI API key (optional, for AI features)

4. **Set up the database**:
   
   **On Windows**:
   ```bash
   .\scripts\setup-db.bat
   ```
   
   **On macOS/Linux**:
   ```bash
   chmod +x scripts/setup-db.sh
   ./scripts/setup-db.sh
   ```
   
   Or manually:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3001`

## 🔧 Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `NODE_ENV` | Environment mode | `development` | No |
| `PORT` | Server port | `3001` | No |
| `DATABASE_URL` | PostgreSQL connection string | - | Yes |
| `JWT_SECRET` | JWT signing secret | - | Yes |
| `JWT_EXPIRES_IN` | JWT expiration time | `7d` | No |
| `BCRYPT_SALT_ROUNDS` | Password hashing rounds | `12` | No |
| `OPENAI_API_KEY` | OpenAI API key for AI features | - | No |
| `ALLOWED_ORIGINS` | CORS allowed origins | `localhost` origins | No |
| `RATE_LIMIT_MAX` | Max requests per window | `1000` | No |
| `LOG_LEVEL` | Logging level | `info` | No |

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/verify` - Verify JWT token

### Events
- `GET /api/events` - Get events with filtering and pagination
- `POST /api/events` - Create a new event
- `GET /api/events/:id` - Get event by ID
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event
- `PATCH /api/events/:id/complete` - Mark event as completed
- `GET /api/events/today` - Get today's events
- `GET /api/events/upcoming` - Get upcoming events
- `GET /api/events/stats` - Get event statistics
- `PATCH /api/events/bulk/status` - Bulk update event status

### Categories
- `GET /api/categories` - Get user categories
- `POST /api/categories` - Create a new category
- `GET /api/categories/:id` - Get category by ID
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category
- `GET /api/categories/stats` - Get category statistics
- `GET /api/categories/activity` - Get categories with recent activity
- `POST /api/categories/:fromCategoryId/reassign` - Reassign events between categories

### AI Features
- `GET /api/ai/features` - Get available AI features
- `POST /api/ai/parse-task` - Parse natural language into event data
- `GET /api/ai/insights` - Get productivity insights
- `GET /api/ai/suggestions` - Get smart event suggestions
- `POST /api/ai/meeting-agenda` - Generate meeting agenda
- `GET /api/ai/schedule-optimization` - Get schedule optimization tips
- `POST /api/ai/chat` - Chat with AI assistant

### Analytics
- `GET /api/analytics/habits` - Get habit analytics
- `GET /api/analytics/productivity` - Get productivity metrics
- `GET /api/analytics/time` - Get time analysis
- `GET /api/analytics/dashboard` - Get comprehensive dashboard data
- `GET /api/analytics/summary` - Get analytics summary
- `GET /api/analytics/export` - Export analytics data (JSON/CSV)

### Health & Info
- `GET /api/health` - API health check
- `GET /health` - Server health check
- `GET /health/db` - Database health check
- `GET /api` - API information

## 🗄️ Database Schema

The application uses PostgreSQL with the following main entities:

- **Users**: User accounts with preferences and settings
- **Events**: Calendar events with recurrence support
- **Categories**: Event categorization with colors
- **Habits**: Habit tracking linked to events

See `prisma/schema.prisma` for the complete database schema.

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## 🤖 AI Features

The API integrates with OpenAI to provide intelligent features:

1. **Natural Language Parsing**: Convert text like "Meeting with team tomorrow at 2pm" into structured event data
2. **Productivity Insights**: AI-generated insights about productivity patterns
3. **Smart Suggestions**: Event suggestions based on user patterns
4. **Meeting Agendas**: Auto-generate meeting agendas based on event details

To enable AI features, set the `OPENAI_API_KEY` environment variable.

## 📊 Analytics

Comprehensive analytics and habit tracking:

- Habit completion rates and quality scores
- Productivity metrics and scores
- Time analysis and utilization
- Category performance
- Daily and weekly patterns
- Export capabilities (JSON/CSV)

## 🛡️ Security

- Rate limiting (1000 requests per 15 minutes by default)
- CORS protection with configurable origins
- Helmet.js security headers
- Input validation with Joi
- SQL injection protection with Prisma
- Password hashing with bcrypt
- JWT token authentication
- Request logging and monitoring

## 🚦 Scripts

```bash
# Development
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm run start        # Start production server

# Database
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Run database migrations
npm run db:seed      # Seed database with demo data
npm run db:studio    # Open Prisma Studio

# Testing & Quality
npm run test         # Run tests
npm run test:watch   # Run tests in watch mode
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
```

## 🧪 Testing

The API includes a demo user account for testing:

**Email**: `demo@calendarpilot.com`  
**Password**: `demo123456`

This account comes with sample data including events, categories, and habits for testing analytics features.

## 📝 Development

### Project Structure

```
backend/
├── src/
│   ├── controllers/     # Request handlers
│   ├── services/        # Business logic
│   ├── middleware/      # Express middleware
│   ├── routes/          # API routes
│   ├── utils/           # Utility functions
│   └── server.ts        # Express app setup
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Database seeding
├── scripts/             # Setup scripts
├── logs/                # Log files
└── dist/                # Compiled JavaScript
```

### Adding New Features

1. Define the database schema in `prisma/schema.prisma`
2. Create service classes in `src/services/`
3. Implement controllers in `src/controllers/`
4. Add routes in `src/routes/`
5. Add validation schemas in `src/middleware/validation.ts`
6. Update the main router in `src/routes/index.ts`

## 🚀 Deployment

### Environment Setup

1. Set `NODE_ENV=production`
2. Use a secure `JWT_SECRET`
3. Configure production database URL
4. Set up proper CORS origins
5. Configure rate limiting for production load

### Build and Start

```bash
npm run build
npm start
```

### Docker (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
COPY prisma ./prisma
EXPOSE 3001
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run linting and tests
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:

1. Check the API health endpoints
2. Review the logs in the `logs/` directory
3. Verify environment variables are set correctly
4. Ensure PostgreSQL is running and accessible
5. Check the database connection with `/health/db`

## 🔄 API Versioning

The API currently uses URL versioning with `/api` prefix. Future versions will use `/api/v2`, etc.

## 📈 Performance

- Database queries are optimized with proper indexing
- Rate limiting prevents abuse
- Request/response logging for monitoring
- Graceful shutdown handling
- Database connection pooling with Prisma

---

Built with ❤️ for CalendarPilot