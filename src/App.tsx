import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Activity, Camera, StopCircle, RefreshCw, AlertCircle, Play } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for Tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type LogEntry = {
  id: string;
  timestamp: Date;
  activity: string;
};

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [currentActivity, setCurrentActivity] = useState<string>('Waiting to start...');
  
  // Ref to hold the latest state for the async loop
  const isRecordingRef = useRef(isRecording);
  const isAnalyzingRef = useRef(isAnalyzing);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    isAnalyzingRef.current = isAnalyzing;
  }, [isAnalyzing]);

  const startCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsRecording(true);
      setCurrentActivity('Camera active. Starting analysis...');
      
      // Start the analysis loop
      analyzeLoop();
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Could not access camera. Please ensure permissions are granted.');
      setIsRecording(false);
    }
  };

  const stopCamera = () => {
    setIsRecording(false);
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setCurrentActivity('System offline.');
  };

  const captureFrame = (): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Get base64 JPEG data
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    // Remove the data:image/jpeg;base64, prefix
    return dataUrl.split(',')[1];
  };

  const analyzeFrame = async () => {
    if (isAnalyzingRef.current || !isRecordingRef.current) return;
    
    const base64Data = captureFrame();
    if (!base64Data) return;

    setIsAnalyzing(true);
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data
            }
          },
          {
            text: "Analyze this image and identify the primary human activity taking place. Respond with ONLY a short, specific phrase (e.g., 'Typing on a keyboard', 'Drinking water', 'Standing', 'Stretching'). If no human is clearly visible, respond with 'No human detected'."
          }
        ],
        config: {
          temperature: 0.2,
        }
      });

      const activityText = response.text?.trim() || 'Unknown activity';
      
      setCurrentActivity(activityText);
      
      setLogs(prev => {
        const newLog: LogEntry = {
          id: Math.random().toString(36).substring(7),
          timestamp: new Date(),
          activity: activityText
        };
        
        // Keep last 50 logs
        return [newLog, ...prev].slice(0, 50);
      });
      
    } catch (err) {
      console.error('Analysis error:', err);
      // Don't set global error, just log it, so the loop can continue
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeLoop = useCallback(() => {
    const loop = async () => {
      if (!isRecordingRef.current) return;
      
      await analyzeFrame();
      
      // Wait 3 seconds before next analysis
      setTimeout(loop, 3000);
    };
    
    // Start first iteration
    setTimeout(loop, 1000); // Give camera a second to warm up
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between bg-[#0a0a0a]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
            <Activity className="w-4 h-4 text-emerald-500" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wide uppercase text-gray-200">ActiVision-AI</h1>
            <p className="text-[10px] text-gray-500 font-mono tracking-wider">Human Activity Recognition</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              isRecording ? "bg-emerald-500 animate-pulse" : "bg-gray-600"
            )} />
            <span className="text-xs font-mono text-gray-400">
              {isRecording ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>
          
          <button
            onClick={isRecording ? stopCamera : startCamera}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer",
              isRecording 
                ? "bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20" 
                : "bg-emerald-500 text-black hover:bg-emerald-400"
            )}
          >
            {isRecording ? <StopCircle className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isRecording ? 'Stop System' : 'Initialize'}
          </button>
        </div>
      </header>

      <main className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
        
        {/* Left Column: Video Feed & Current Status */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Main Video Container */}
          <div className="relative rounded-xl overflow-hidden bg-[#111] border border-white/10 aspect-video shadow-2xl">
            {error ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-red-400 p-6 text-center bg-red-500/5">
                <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
                <p className="text-sm">{error}</p>
              </div>
            ) : (
              <>
                <video 
                  ref={videoRef} 
                  className={cn(
                    "w-full h-full object-cover transition-opacity duration-500",
                    isRecording ? "opacity-100" : "opacity-0"
                  )}
                  playsInline
                  muted
                />
                
                {!isRecording && !error && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500">
                    <Camera className="w-12 h-12 mb-4 opacity-20" />
                    <p className="text-sm font-mono uppercase tracking-widest">Camera Offline</p>
                  </div>
                )}

                {/* Scanning Overlay Effect */}
                {isRecording && (
                  <div className="absolute inset-0 pointer-events-none border-2 border-emerald-500/20 rounded-xl">
                    <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-md border border-white/10">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-mono text-emerald-500 uppercase tracking-wider">REC</span>
                    </div>
                    
                    {isAnalyzing && (
                      <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-md border border-white/10">
                        <RefreshCw className="w-3 h-3 text-blue-400 animate-spin" />
                        <span className="text-[10px] font-mono text-blue-400 uppercase tracking-wider">Analyzing</span>
                      </div>
                    )}
                    
                    {/* Crosshairs */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 border border-white/20 rounded-full flex items-center justify-center">
                      <div className="w-1 h-1 bg-emerald-500/50 rounded-full" />
                    </div>
                  </div>
                )}
              </>
            )}
            
            {/* Hidden canvas for capturing frames */}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Current Activity Display */}
          <div className="bg-[#111] border border-white/10 rounded-xl p-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
            <h2 className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Current Detection</h2>
            <p className="text-2xl sm:text-3xl font-light tracking-tight text-white">
              {currentActivity}
            </p>
          </div>
        </div>

        {/* Right Column: Activity Log */}
        <div className="bg-[#111] border border-white/10 rounded-xl flex flex-col h-[600px] lg:h-auto">
          <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#151515] rounded-t-xl">
            <h3 className="text-xs font-mono text-gray-400 uppercase tracking-widest">Activity Log</h3>
            <span className="text-[10px] font-mono bg-white/5 px-2 py-1 rounded text-gray-500">
              {logs.length} entries
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-600 text-sm font-mono">
                No data recorded yet.
              </div>
            ) : (
              logs.map((log, index) => (
                <div 
                  key={log.id} 
                  className={cn(
                    "p-3 rounded-lg border transition-all",
                    index === 0 
                      ? "bg-emerald-500/5 border-emerald-500/20" 
                      : "bg-white/5 border-white/5"
                  )}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-mono text-gray-500">
                      {log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    {index === 0 && (
                      <span className="text-[9px] font-mono text-emerald-500 uppercase tracking-wider bg-emerald-500/10 px-1.5 py-0.5 rounded">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className={cn(
                    "text-sm",
                    index === 0 ? "text-emerald-100" : "text-gray-300"
                  )}>
                    {log.activity}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
