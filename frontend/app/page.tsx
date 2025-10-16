'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  Upload, 
  Mic, 
  Play, 
  Pause, 
  Download, 
  Loader2, 
  Users, 
  Volume2, 
  FileAudio, 
  Sparkles,
  CheckCircle,
  AlertCircle,
  Zap,
  Headphones,
  MessageSquare
} from 'lucide-react'

const API_BASE_URL = 'http://localhost:8000'

export default function Home() {
  const [text, setText] = useState('')
  const [voiceFile, setVoiceFile] = useState<File | null>(null)
  const [selectedVoice, setSelectedVoice] = useState<string>('')
  const [voices, setVoices] = useState<any[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [synthesizedAudio, setSynthesizedAudio] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoadingVoices, setIsLoadingVoices] = useState(true)
  const [currentStep, setCurrentStep] = useState<'idle' | 'uploading' | 'cloning' | 'synthesizing' | 'complete'>('idle')
  const [selectedVoiceData, setSelectedVoiceData] = useState<any>(null)
  
  const audioRef = useRef<HTMLAudioElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Fetch available voices on component mount
  useEffect(() => {
    const fetchVoices = async () => {
      try {
        setIsLoadingVoices(true)
        const response = await fetch(`${API_BASE_URL}/voices`)
        const data = await response.json()
        setVoices(data.voices || [])
      } catch (error) {
        console.error('Failed to fetch voices:', error)
      } finally {
        setIsLoadingVoices(false)
      }
    }
    fetchVoices()
  }, [])

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Check file type
      const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/wave']
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload an MP3 or WAV file')
        return
      }
      
      // Check file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB')
        return
      }
      
      setVoiceFile(file)
      setSelectedVoice('') // Clear preset selection when file is selected
      setError(null)
    }
  }

  const handleVoiceSelect = (voiceId: string) => {
    setSelectedVoice(voiceId)
    setVoiceFile(null) // Clear file selection when preset is selected
    setError(null)
    setCurrentStep('idle')
    
    // Find and set the selected voice data
    const voiceData = voices.find(v => v.id === voiceId)
    setSelectedVoiceData(voiceData)
  }

  const handleSynthesize = async () => {
    if (!text.trim() || (!voiceFile && !selectedVoice)) {
      setError('Please provide text and either upload a voice file or select a preset voice')
      return
    }

    setIsProcessing(true)
    setProgress(0)
    setError(null)
    setSynthesizedAudio(null)
    setCurrentStep('uploading')

    try {
      const formData = new FormData()
      formData.append('text', text)
      
      if (voiceFile) {
        formData.append('voice_file', voiceFile)
        setCurrentStep('cloning')
      } else {
        setCurrentStep('synthesizing')
      }
      
      if (selectedVoice) {
        formData.append('selected_voice', selectedVoice)
      }

      // Dynamic progress updates with step changes
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) return prev
          const increment = Math.random() * 15
          const newProgress = prev + increment
          
          // Update step based on progress
          if (newProgress > 30 && currentStep === 'uploading') {
            setCurrentStep(voiceFile ? 'cloning' : 'synthesizing')
          }
          if (newProgress > 70 && (currentStep === 'cloning' || currentStep === 'synthesizing')) {
            setCurrentStep('synthesizing')
          }
          
          return newProgress
        })
      }, 300)

      const response = await fetch(`${API_BASE_URL}/clone-voice`, {
        method: 'POST',
        body: formData,
      })

      clearInterval(progressInterval)
      setProgress(100)
      setCurrentStep('complete')

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Failed to synthesize voice')
      }

      // Create blob URL for the audio
      const audioBlob = await response.blob()
      const audioUrl = URL.createObjectURL(audioBlob)
      setSynthesizedAudio(audioUrl)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setCurrentStep('idle')
    } finally {
      setIsProcessing(false)
      setTimeout(() => {
        setProgress(0)
        setCurrentStep('idle')
      }, 2000)
    }
  }

  const handlePlayPause = () => {
    if (!audioRef.current || !synthesizedAudio) return

    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play()
      setIsPlaying(true)
    }
  }

  const handleDownload = () => {
    if (!synthesizedAudio) return
    
    const link = document.createElement('a')
    link.href = synthesizedAudio
    link.download = 'synthesized-voice.mp3'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleAudioEnded = () => {
    setIsPlaying(false)
  }

  const getStepMessage = () => {
    switch (currentStep) {
      case 'uploading': return 'Uploading your voice sample...'
      case 'cloning': return 'Cloning your voice with AI...'
      case 'synthesizing': return 'Synthesizing speech...'
      case 'complete': return 'Voice synthesis complete!'
      default: return 'Ready to create amazing voices'
    }
  }

  const getStepIcon = () => {
    switch (currentStep) {
      case 'uploading': return <Upload className="h-4 w-4" />
      case 'cloning': return <Sparkles className="h-4 w-4" />
      case 'synthesizing': return <Zap className="h-4 w-4" />
      case 'complete': return <CheckCircle className="h-4 w-4" />
      default: return <Mic className="h-4 w-4" />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <div className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl">
                <Volume2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Voicebook
                </h1>
                <p className="text-sm text-muted-foreground">AI-Powered Voice Cloning</p>
              </div>
            </div>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              AI-Powered
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 space-y-8">

        {/* Status Card */}
        <Card className="border-0 shadow-lg bg-gradient-to-r from-blue-50 to-purple-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-full ${isProcessing ? 'bg-blue-100 animate-pulse' : 'bg-green-100'}`}>
                  {getStepIcon()}
                </div>
                <div>
                  <p className="font-medium text-foreground">{getStepMessage()}</p>
                  <p className="text-sm text-muted-foreground">
                    {isProcessing ? 'Processing your request...' : 'Select a voice and enter text to get started'}
                  </p>
                </div>
              </div>
              {isProcessing && (
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-600">{Math.round(progress)}%</div>
                  <Progress value={progress} className="w-24 mt-1" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Voice Selection Section */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-xl">
                <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg">
                  <Users className="h-5 w-5 text-white" />
                </div>
                Voice Selection
              </CardTitle>
              <CardDescription>
                Choose from available AI voices or upload your own to clone
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Preset Voice Selection */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-blue-500" />
                  <label className="text-sm font-semibold">Available AI Voices</label>
                </div>
                
                {isLoadingVoices ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : (
                  <Select value={selectedVoice} onValueChange={handleVoiceSelect}>
                    <SelectTrigger className="w-full h-12">
                      <SelectValue placeholder="Choose an AI voice..." />
                    </SelectTrigger>
                    <SelectContent>
                      {voices.map((voice) => (
                        <SelectItem key={voice.id} value={voice.id}>
                          <div className="flex items-center space-x-3 py-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs">
                                {voice.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <span className="font-medium">{voice.name}</span>
                              <span className="text-xs text-muted-foreground">{voice.description}</span>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                
                {selectedVoiceData && (
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                          {selectedVoiceData.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-blue-900">{selectedVoiceData.name}</p>
                        <p className="text-sm text-blue-700">{selectedVoiceData.description}</p>
                      </div>
                      <Badge variant="secondary" className="ml-auto">
                        {selectedVoiceData.category}
                      </Badge>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Voice File Upload */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <FileAudio className="h-4 w-4 text-purple-500" />
                  <label className="text-sm font-semibold">Upload Your Voice</label>
                </div>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/mpeg,audio/wav,audio/mp3,audio/wave"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-12 border-dashed border-2 hover:border-purple-300 hover:bg-purple-50 transition-colors"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {voiceFile ? voiceFile.name : 'Choose Voice File (MP3/WAV)'}
                </Button>
                {voiceFile && (
                  <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center space-x-3">
                      <FileAudio className="h-8 w-8 text-purple-500" />
                      <div>
                        <p className="font-medium text-purple-900">{voiceFile.name}</p>
                        <p className="text-sm text-purple-700">
                          {(voiceFile.size / 1024 / 1024).toFixed(2)} MB • Ready to clone
                        </p>
                      </div>
                      <CheckCircle className="h-5 w-5 text-green-500 ml-auto" />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Text Input Section */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-xl">
                <div className="p-2 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg">
                  <MessageSquare className="h-5 w-5 text-white" />
                </div>
                Text to Synthesize
              </CardTitle>
              <CardDescription>
                Enter the text you want to synthesize in your chosen voice
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Enter your text here... (e.g., 'Hello, this is a test of the voice synthesis system.')"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-[140px] resize-none border-2 focus:border-blue-300 transition-colors"
              />
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{text.length} characters</span>
                <span>Recommended: 10-500 characters</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Section */}
        <Card className="border-0 shadow-lg">
          <CardContent className="p-8">
            <div className="flex flex-col items-center space-y-6">
              <Button
                onClick={handleSynthesize}
                disabled={isProcessing || !text.trim() || (!voiceFile && !selectedVoice)}
                size="lg"
                className="w-full max-w-md h-14 text-lg font-semibold bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                    {currentStep === 'uploading' && 'Uploading...'}
                    {currentStep === 'cloning' && 'Cloning Voice...'}
                    {currentStep === 'synthesizing' && 'Synthesizing...'}
                    {currentStep === 'complete' && 'Complete!'}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5 mr-3" />
                    Synthesize Voice
                  </>
                )}
              </Button>

              {error && (
                <Alert variant="destructive" className="w-full max-w-md">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Output Section */}
        {synthesizedAudio && (
          <Card className="border-0 shadow-lg bg-gradient-to-r from-green-50 to-blue-50">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-xl">
                <div className="p-2 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-white" />
                </div>
                Synthesized Audio
              </CardTitle>
              <CardDescription>
                Your text has been successfully synthesized! Listen to the result below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Audio Player */}
              <div className="bg-white rounded-xl p-6 shadow-sm border">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full">
                    <Volume2 className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Generated Audio</h3>
                    <p className="text-sm text-muted-foreground">
                      {selectedVoiceData ? `Using ${selectedVoiceData.name} voice` : 'Using cloned voice'}
                    </p>
                  </div>
                </div>
                
                <audio
                  ref={audioRef}
                  src={synthesizedAudio}
                  onEnded={handleAudioEnded}
                  className="w-full mb-4"
                  controls
                />
                
                <div className="flex gap-3">
                  <Button
                    onClick={handlePlayPause}
                    disabled={!synthesizedAudio}
                    className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-4 w-4 mr-2" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-2" />
                        Play
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDownload}
                    disabled={!synthesizedAudio}
                    className="flex-1"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download MP3
                  </Button>
                </div>
              </div>

              {/* Success Message */}
              <div className="flex items-center space-x-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <div>
                  <p className="font-medium text-green-900">Synthesis Complete!</p>
                  <p className="text-sm text-green-700">
                    Your audio has been generated successfully. You can play it above or download it to your device.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            Voicebook - AI Voice Cloning Platform
          </p>
        </div>
      </div>
    </div>
  )
}

