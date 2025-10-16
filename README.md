# Voicebook - Voice Cloning App

A full-stack application that allows users to clone voices from audio samples and synthesize speech using AI. Built with FastAPI backend and Next.js frontend.
<img width="1268" height="750" alt="image" src="https://github.com/user-attachments/assets/3dc977b3-4a68-46c6-ab74-078f9df36c9d" />


## Features

- 🎤 Upload voice samples (MP3/WAV)
- 🔄 Convert audio to optimal format for processing
- 🤖 Clone voices using ElevenLabs API
- 📝 Synthesize custom text in cloned voices
- 🎵 Play and download synthesized audio
- 📱 Modern, responsive UI with shadcn/ui

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **ElevenLabs** - AI voice cloning and synthesis
- **Pydub** - Audio processing
- **Uvicorn** - ASGI server

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **Lucide React** - Icons

## Prerequisites

- Python 3.8+
- Node.js 18+
- ElevenLabs API key

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd Voicebook
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp env.example .env
# Edit .env and add your ElevenLabs API key
```

Edit `.env` file:
```env
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Get ElevenLabs API Key

1. Go to [ElevenLabs](https://elevenlabs.io/)
2. Sign up for an account
3. Navigate to your profile settings
4. Copy your API key
5. Add it to your `.env` file

## Running the Application

### Start Backend

```bash
cd backend
source venv/bin/activate  # On Windows: venv\Scripts\activate
python main.py
```

The backend will be available at `http://localhost:8000`

### Start Frontend

```bash
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Usage

1. **Upload Voice Sample**: Click "Choose Voice File" and select an MP3 or WAV file (max 10MB)
2. **Enter Text**: Type the text you want to synthesize in the text area
3. **Synthesize**: Click "Synthesize Voice" to process your request
4. **Play/Download**: Once processing is complete, you can play or download the synthesized audio

## API Endpoints

### POST `/clone-voice`
Clones a voice from uploaded sample and synthesizes text.

**Parameters:**
- `text` (form): Text to synthesize
- `voice_file` (file): Audio file (MP3/WAV)

**Response:**
- Returns MP3 file with synthesized speech

### GET `/health`
Health check endpoint.

**Response:**
```json
{"status": "healthy"}
```

## File Structure

```
Voicebook/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── requirements.txt     # Python dependencies
│   ├── env.example         # Environment variables template
│   └── uploads/            # Temporary file storage
├── frontend/
│   ├── app/
│   │   ├── globals.css     # Global styles
│   │   ├── layout.tsx      # Root layout
│   │   └── page.tsx        # Main page
│   ├── components/
│   │   └── ui/             # shadcn/ui components
│   ├── lib/
│   │   └── utils.ts        # Utility functions
│   ├── package.json        # Node.js dependencies
│   └── tailwind.config.js  # Tailwind configuration
└── README.md
```

## Configuration

### Backend Configuration

- `ELEVENLABS_API_KEY`: Your ElevenLabs API key
- `UPLOAD_DIR`: Directory for temporary file storage
- `MAX_FILE_SIZE`: Maximum file size in bytes (default: 10MB)

### Frontend Configuration

- `API_BASE_URL`: Backend API URL (default: http://localhost:8000)

## Troubleshooting

### Common Issues

1. **ElevenLabs API Error**: Make sure your API key is valid and has sufficient credits
2. **File Upload Error**: Check file size (max 10MB) and format (MP3/WAV only)
3. **CORS Error**: Ensure backend is running on port 8000 and frontend on port 3000
4. **Audio Playback Issues**: Check browser audio permissions

### Debug Mode

To run backend in debug mode:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support, please open an issue on GitHub or contact the development team.

