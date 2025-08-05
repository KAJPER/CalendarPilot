#!/bin/bash

echo "🚀 Setting up CalendarPilot Database..."

# Check if PostgreSQL is running
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL is not installed or not in PATH"
    echo "Please install PostgreSQL first:"
    echo "  - macOS: brew install postgresql"
    echo "  - Ubuntu: sudo apt-get install postgresql postgresql-contrib"
    echo "  - Windows: Download from https://www.postgresql.org/download/windows/"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "⚠️  Please update the DATABASE_URL in .env file with your PostgreSQL credentials"
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Run database migrations
echo "🗄️  Running database migrations..."
npx prisma db push

# Seed database with demo data
echo "🌱 Seeding database with demo data..."
npm run db:seed

echo "✅ Database setup completed!"
echo ""
echo "🎉 Your CalendarPilot backend is ready!"
echo ""
echo "Next steps:"
echo "1. Update your .env file with the correct DATABASE_URL"
echo "2. If you want AI features, add your OPENAI_API_KEY to .env"
echo "3. Run 'npm run dev' to start the development server"
echo ""
echo "Demo credentials:"
echo "📧 Email: demo@calendarpilot.com"
echo "🔑 Password: demo123456"