@echo off
echo 🎤 Starting Voicebook...

REM Check if virtual environment exists
if not exist "backend\venv" (
    echo 📦 Setting up Python virtual environment...
    cd backend
    python -m venv venv
    call venv\Scripts\activate
    pip install -r requirements.txt
    cd ..
)

REM Check if .env file exists
if not exist "backend\.env" (
    echo ⚠️  Please create backend\.env file with your ElevenLabs API key
    echo    Copy backend\env.example to backend\.env and add your API key
    pause
    exit /b 1
)

REM Check if node_modules exists
if not exist "frontend\node_modules" (
    echo 📦 Installing frontend dependencies...
    cd frontend
    npm install
    cd ..
)

echo 🚀 Starting backend server...
cd backend
start "Backend" cmd /k "venv\Scripts\activate && python main.py"

echo 🚀 Starting frontend server...
cd ..\frontend
start "Frontend" cmd /k "npm run dev"

echo ✅ Voicebook is running!
echo    Backend: http://localhost:8000
echo    Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause >nul

