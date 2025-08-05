@echo off
echo 🚀 Setting up CalendarPilot Database...

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist .env (
    echo 📝 Creating .env file from .env.example...
    copy .env.example .env
    echo ⚠️  Please update the DATABASE_URL in .env file with your PostgreSQL credentials
)

REM Generate Prisma client
echo 🔧 Generating Prisma client...
call npx prisma generate
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed to generate Prisma client
    pause
    exit /b 1
)

REM Run database migrations
echo 🗄️  Running database migrations...
call npx prisma db push
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed to run database migrations
    echo Make sure PostgreSQL is running and DATABASE_URL is correct
    pause
    exit /b 1
)

REM Seed database with demo data
echo 🌱 Seeding database with demo data...
call npm run db:seed
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed to seed database
    pause
    exit /b 1
)

echo ✅ Database setup completed!
echo.
echo 🎉 Your CalendarPilot backend is ready!
echo.
echo Next steps:
echo 1. Update your .env file with the correct DATABASE_URL
echo 2. If you want AI features, add your OPENAI_API_KEY to .env
echo 3. Run 'npm run dev' to start the development server
echo.
echo Demo credentials:
echo 📧 Email: demo@calendarpilot.com
echo 🔑 Password: demo123456
echo.
pause