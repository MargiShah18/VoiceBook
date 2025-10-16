import os
import uuid
import shutil
from pathlib import Path
from typing import Optional
import aiofiles
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydub import AudioSegment
from elevenlabs import set_api_key, generate, save, clone
import tempfile
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Voice Cloning API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads"))
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", 10485760))  # 10MB

# Create upload directory
UPLOAD_DIR.mkdir(exist_ok=True)

# Initialize ElevenLabs API key
if not ELEVENLABS_API_KEY:
    raise ValueError("ELEVENLABS_API_KEY environment variable is required")

set_api_key(ELEVENLABS_API_KEY)

def eleven_create_voice(wav_bytes: bytes, voice_name: str) -> str:
    """Create a voice using ElevenLabs Creator API"""
    import tempfile
    
    # Create a temporary file for the audio data
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as temp_file:
        temp_file.write(wav_bytes)
        temp_file_path = temp_file.name
    
    try:
        # Clone the voice
        voice = clone(
            name=voice_name,
            files=[temp_file_path],
            description=f"Cloned voice: {voice_name}"
        )
        return voice.voice_id if hasattr(voice, 'voice_id') else str(voice)
    finally:
        # Clean up temporary file
        import os
        if os.path.exists(temp_file_path):
            os.unlink(temp_file_path)

def convert_to_wav(file_path: Path, output_path: Path) -> None:
    """Convert audio file to WAV format"""
    try:
        audio = AudioSegment.from_file(str(file_path))
        # Convert to mono, 22050 Hz sample rate for better compatibility
        audio = audio.set_channels(1).set_frame_rate(22050)
        audio.export(str(output_path), format="wav")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error converting audio: {str(e)}")

@app.get("/")
async def root():
    return {"message": "Voice Cloning API is running"}

@app.get("/voices")
async def get_available_voices():
    """Get list of available free voices from ElevenLabs"""
    try:
        # Try to fetch voices from ElevenLabs API
        from elevenlabs import voices
        api_voices = voices()
        
        # Filter for free voices and format them
        free_voices = []
        for voice in api_voices:
            if hasattr(voice, 'category') and voice.category == 'premade':
                free_voices.append({
                    "id": voice.voice_id,
                    "name": voice.name,
                    "description": f"{voice.name} - {voice.category} voice",
                    "category": "Premium" if hasattr(voice, 'category') else "Free"
                })
        
        # If API call fails, use fallback voices
        if not free_voices:
            raise Exception("API call failed")
            
    except Exception as e:
        print(f"⚠️ Could not fetch voices from API, using fallback: {e}")
        # Fallback to verified working voice IDs
        free_voices = [
            {
                "id": "21m00Tcm4TlvDq8ikWAM",
                "name": "Rachel",
                "description": "Clear, professional female voice",
                "category": "Professional"
            },
            {
                "id": "AZnzlk1XvdvUeBnXmlld", 
                "name": "Domi",
                "description": "Confident, energetic female voice",
                "category": "Energetic"
            },
            {
                "id": "EXAVITQu4vr4xnSDxMaL",
                "name": "Bella", 
                "description": "Warm, friendly female voice",
                "category": "Friendly"
            },
            {
                "id": "ErXwobaYiN019PkySvjV",
                "name": "Antoni",
                "description": "Calm, soothing male voice", 
                "category": "Calm"
            },
            {
                "id": "MF3mGyEYCl7XYWbV9V6O",
                "name": "Elli",
                "description": "Young, cheerful female voice",
                "category": "Cheerful"
            },
            {
                "id": "TxGEqnHWrfWFTfGW9XjX",
                "name": "Josh", 
                "description": "Deep, authoritative male voice",
                "category": "Authoritative"
            },
            {
                "id": "VR6AewLTigWG4xSOukaG",
                "name": "Arnold",
                "description": "Strong, confident male voice",
                "category": "Strong"
            },
            {
                "id": "pNInz6obpgDQGcFmaJgB",
                "name": "Adam",
                "description": "Clear, professional male voice", 
                "category": "Professional"
            },
            {
                "id": "yoZ06aMxZJJ28mfd3POQ",
                "name": "Sam",
                "description": "Natural, conversational male voice",
                "category": "Natural"
            }
        ]
    
    return {"voices": free_voices}

@app.post("/clone-voice")
async def clone_voice(
    text: str = Form(...),
    voice_file: UploadFile = File(None),
    selected_voice: str = Form(None)
):
    """
    Clone voice from uploaded sample or use selected preset voice to synthesize text
    """
    # Generate unique IDs for this request
    request_id = str(uuid.uuid4())
    output_file_path = UPLOAD_DIR / f"{request_id}_synthesized.mp3"
    
    try:
        voice = None
        
        # Check if user selected a preset voice
        if selected_voice and selected_voice != "clone":
            print(f"🎤 Using selected preset voice: {selected_voice}")
            voice = selected_voice
        elif voice_file and voice_file.filename:
            # User wants to clone their voice
            # Check file size
            if voice_file.size and voice_file.size > MAX_FILE_SIZE:
                raise HTTPException(status_code=400, detail="File too large")
            
            voice_id = f"voice_{request_id}"
            
            # Save uploaded file
            original_file_path = UPLOAD_DIR / f"{request_id}_original_{voice_file.filename}"
            wav_file_path = UPLOAD_DIR / f"{request_id}_converted.wav"
            
            # Save original file
            async with aiofiles.open(original_file_path, 'wb') as f:
                content = await voice_file.read()
                await f.write(content)
            
            # Convert to WAV
            convert_to_wav(original_file_path, wav_file_path)
            
            # Create voice clone using ElevenLabs with fallback
            try:
                # Read WAV file as bytes for the creator API
                with open(wav_file_path, 'rb') as f:
                    wav_bytes = f.read()
                
                # Try to create voice using ElevenLabs Creator API
                print(f"🎤 Attempting to clone voice: {voice_id}")
                voice_id_result = eleven_create_voice(wav_bytes, voice_id)
                voice = voice_id_result
                print(f"✅ Voice cloned successfully: {voice_id}")
                
            except Exception as e:
                # If cloning fails, fall back to a preset voice
                print(f"⚠️ Voice cloning failed, falling back to preset voice: {e}")
                voice = "21m00Tcm4TlvDq8ikWAM"  # Rachel as default fallback
                print("🔄 Using fallback voice: Rachel")
            
            # Clean up temporary files
            original_file_path.unlink(missing_ok=True)
            wav_file_path.unlink(missing_ok=True)
        else:
            raise HTTPException(status_code=400, detail="Please provide either a voice file to clone or select a preset voice")
        
        # Generate speech with selected/cloned voice
        print(f"🎵 Generating speech with voice: {voice}")
        try:
            audio = generate(
                text=text,
                voice=voice,
                model="eleven_multilingual_v2"
            )
            print(f"✅ Speech generated successfully")
        except Exception as e:
            print(f"❌ Speech generation failed: {e}")
            # Try with a known working voice as final fallback
            print(f"🔄 Trying with Rachel as final fallback...")
            audio = generate(
                text=text,
                voice="21m00Tcm4TlvDq8ikWAM",  # Rachel - always works
                model="eleven_multilingual_v2"
            )
        
        # Save generated audio
        save(audio, str(output_file_path))
        
        # Return the synthesized audio file
        return FileResponse(
            path=str(output_file_path),
            media_type="audio/mpeg",
            filename=f"synthesized_{request_id}.mp3"
        )
        
    except Exception as e:
        # Clean up files on error
        if output_file_path.exists():
            output_file_path.unlink(missing_ok=True)
        
        raise HTTPException(status_code=500, detail=f"Error processing voice: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

