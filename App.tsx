import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Upload, Music, Loader2, Play, Square, FileMusic, Info, Library, Trash2 } from 'lucide-react';
import MusicBoxDisplay from './components/MusicBoxDisplay';
import { analyzeSheetMusic } from './services/geminiService';
import { playSong, stopSong, initAudio } from './services/audioService';
import { getLibrary, saveSongToLibrary, deleteSongFromLibrary } from './services/storageService';
import { SongData, AnalysisStatus } from './types';

const SAMPLE_SONG: SongData = {
    title: "Twinkle Twinkle (Demo)",
    tempo: 100,
    notes: [
        { pitch: "C4", startBeat: 0, duration: 1 }, { pitch: "C4", startBeat: 1, duration: 1 },
        { pitch: "G4", startBeat: 2, duration: 1 }, { pitch: "G4", startBeat: 3, duration: 1 },
        { pitch: "A4", startBeat: 4, duration: 1 }, { pitch: "A4", startBeat: 5, duration: 1 },
        { pitch: "G4", startBeat: 6, duration: 2 },
    ]
};

function App() {
  const [status, setStatus] = useState<AnalysisStatus['status']>('idle');
  const [message, setMessage] = useState<string>('');
  const [songData, setSongData] = useState<SongData | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [activePitches, setActivePitches] = useState<string[]>([]);
  
  // Library State
  const [library, setLibrary] = useState<SongData[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);

  const progressIntervalRef = useRef<any>(null);

  // Load library on mount
  useEffect(() => {
    setLibrary(getLibrary());
  }, []);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, []);

  // Handle Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            handleFile(blob);
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [status]);

  const handleFile = async (file: File) => {
    if (status === 'analyzing' || status === 'uploading') return;

    // Preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    processImage(file);
  };

  const startProgressSimulation = () => {
    setProgress(0);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    
    progressIntervalRef.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) return 90;
        const remaining = 90 - prev;
        const jump = Math.max(0.2, Math.random() * (remaining * 0.1)); 
        return prev + jump;
      });
    }, 400);
  };

  const processImage = async (file: File) => {
    setStatus('analyzing');
    setMessage('Examining sheet music...');
    startProgressSimulation();
    setShowLibrary(false);
    
    // Convert to base64
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = async () => {
      const base64data = reader.result as string;
      try {
        const data = await analyzeSheetMusic(base64data);
        
        // Complete progress
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        setProgress(100);
        
        setTimeout(() => {
            setSongData(data);
            setStatus('ready');
            setMessage(`Ready to play: ${data.title}`);
            
            // Auto-save to library
            const updatedLib = saveSongToLibrary(data);
            setLibrary(updatedLib);
        }, 500);

      } catch (e: any) {
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        setStatus('error');
        setMessage(e.message || 'Failed to read sheet music. Try a clearer image.');
        setProgress(0);
      }
    };
  };

  // Called via Tone.Draw to update visual state for plucking animation
  const handleNoteVisual = (note: string) => {
      setActivePitches(prev => [...prev, note]);
      // Remove after short delay to reset animation
      setTimeout(() => {
          setActivePitches(prev => prev.filter(n => n !== note));
      }, 150);
  };

  const handlePlayToggle = async () => {
    if (isPlaying) {
      stopSong();
      setIsPlaying(false);
      setActivePitches([]);
    } else {
      if (!songData) return;
      
      try {
        await initAudio();
        setIsPlaying(true);
        playSong(
            songData, 
            () => {
                setIsPlaying(false);
                setActivePitches([]);
            },
            handleNoteVisual
        );
      } catch (e) {
        console.error(e);
        setIsPlaying(false);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const loadDemo = () => {
      if (status === 'analyzing') return;
      setSongData(SAMPLE_SONG);
      setStatus('ready');
      setImagePreview(null);
      setMessage("Loaded demo song.");
      setProgress(0);
      setShowLibrary(false);
  }

  const loadFromLibrary = (song: SongData) => {
      stopSong();
      setIsPlaying(false);
      setSongData(song);
      setStatus('ready');
      setImagePreview(null); // No image for saved songs usually
      setMessage(`Loaded: ${song.title}`);
      setShowLibrary(false);
  }

  const handleDelete = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      const updated = deleteSongFromLibrary(id);
      setLibrary(updated);
  }

  const getProgressLabel = () => {
      if (progress < 30) return "Scanning parchment...";
      if (progress < 60) return "Deciphering notes...";
      if (progress < 90) return "Punching music card...";
      return "Finalizing mechanism...";
  };

  return (
    <div className="min-h-screen bg-wood-900 text-wood-100 font-sans selection:bg-gold-500 selection:text-wood-900 flex flex-col">
      
      {/* Header */}
      <header className="py-6 border-b border-wood-800 bg-wood-950/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-gold-500 rounded-full flex items-center justify-center text-wood-900 shadow-lg animate-pulse">
                <Music size={20} />
             </div>
             <h1 className="text-2xl font-serif font-bold tracking-wide text-gold-100">MelodyBox</h1>
          </div>
          <div className="flex gap-4 items-center">
            <button 
                onClick={() => setShowLibrary(!showLibrary)}
                className={`flex items-center gap-2 text-sm font-bold px-3 py-1.5 rounded transition-colors ${showLibrary ? 'bg-gold-500 text-wood-900' : 'text-wood-300 hover:text-gold-200'}`}
            >
                <Library size={16} /> Library
            </button>
            <button onClick={loadDemo} className="text-xs text-wood-400 hover:text-gold-300 underline underline-offset-4 disabled:opacity-50 disabled:cursor-not-allowed" disabled={status === 'analyzing'}>
                Try Demo
            </button>
          </div>
        </div>
      </header>

      {/* Library Dropdown/Drawer */}
      {showLibrary && (
          <div className="container mx-auto px-4 relative z-40">
              <div className="absolute right-4 top-2 w-80 max-h-96 overflow-y-auto bg-wood-800 border border-wood-600 rounded-lg shadow-2xl p-2 animate-in fade-in slide-in-from-top-2">
                  <h3 className="text-xs font-bold text-wood-400 uppercase tracking-wider mb-2 px-2">Saved Songs</h3>
                  {library.length === 0 ? (
                      <div className="text-center py-8 text-wood-500 text-sm italic">
                          No saved songs yet. <br/> Upload sheet music to save automatically!
                      </div>
                  ) : (
                      <div className="space-y-1">
                          {library.map((song, i) => (
                              <div 
                                key={song.id || i} 
                                onClick={() => loadFromLibrary(song)}
                                className="group flex justify-between items-center p-3 rounded hover:bg-wood-700 cursor-pointer transition-colors"
                              >
                                  <div className="overflow-hidden">
                                      <p className="font-serif font-bold text-gold-200 truncate">{song.title}</p>
                                      <p className="text-xs text-wood-400">{song.notes.length} notes • {song.tempo} BPM</p>
                                  </div>
                                  <button 
                                    onClick={(e) => handleDelete(e, song.id!)}
                                    className="p-1.5 text-wood-500 hover:text-red-400 hover:bg-wood-600 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                    title="Delete song"
                                  >
                                      <Trash2 size={14} />
                                  </button>
                              </div>
                          ))}
                      </div>
                  )}
              </div>
          </div>
      )}

      <main className="flex-1 container mx-auto px-4 py-8 flex flex-col items-center gap-8">
        
        {/* Intro Text */}
        <div className="text-center max-w-lg space-y-2">
            <h2 className="text-3xl font-serif text-gold-200">Turn Paper into Music</h2>
            <p className="text-wood-300">Upload or paste an image of sheet music. Our AI will wind up the music box mechanism and play it for you.</p>
        </div>

        {/* Main Interface Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 w-full max-w-5xl items-center">
            
            {/* Left: Input Area */}
            <div className="flex flex-col gap-6">
                
                {/* Upload Zone */}
                <div className={`
                    relative border-2 border-dashed rounded-xl p-8 transition-all duration-300 flex flex-col items-center justify-center text-center gap-4 group overflow-hidden
                    ${imagePreview ? 'border-gold-500/50 bg-wood-800/50' : 'border-wood-700 hover:border-gold-400/50 hover:bg-wood-800/30'}
                    ${status === 'analyzing' ? 'opacity-80 cursor-wait' : ''}
                `}>
                    <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleInputChange} 
                        disabled={status === 'analyzing'}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                    />
                    
                    {imagePreview ? (
                        <div className="relative w-full h-48 md:h-64 rounded-lg overflow-hidden shadow-lg border border-wood-600">
                             <img src={imagePreview} alt="Sheet music" className="w-full h-full object-contain bg-white/5" />
                             {status !== 'analyzing' && (
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <p className="text-white font-medium flex items-center gap-2"><Upload size={16} /> Change Image</p>
                                </div>
                             )}
                        </div>
                    ) : (
                        <>
                            <div className="w-16 h-16 rounded-full bg-wood-800 flex items-center justify-center text-wood-400 group-hover:text-gold-400 transition-colors">
                                <FileMusic size={32} />
                            </div>
                            <div className="space-y-1">
                                <p className="text-lg font-medium text-wood-200">Drop sheet music here</p>
                                <p className="text-sm text-wood-400">or click to browse</p>
                            </div>
                            <div className="text-xs text-wood-500 bg-wood-950/50 px-3 py-1 rounded-full border border-wood-800">
                                Supports Paste (Ctrl+V)
                            </div>
                        </>
                    )}
                </div>

                {/* Controls */}
                <div className="bg-wood-800 rounded-xl p-6 border border-wood-700 shadow-xl min-h-[160px] flex flex-col justify-between">
                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                             <p className="text-xs font-bold uppercase tracking-wider text-wood-500">Status</p>
                             {status === 'analyzing' && <span className="text-xs text-gold-500 font-mono">{Math.round(progress)}%</span>}
                        </div>
                        
                        {status === 'analyzing' ? (
                            <div className="space-y-2">
                                <div className="w-full h-3 bg-wood-900 rounded-full border border-wood-700 overflow-hidden shadow-inner relative">
                                    <div 
                                        className="h-full bg-gradient-to-r from-gold-700 via-gold-400 to-gold-500 shadow-[0_0_15px_rgba(251,192,45,0.4)] transition-all duration-300 ease-out"
                                        style={{ width: `${progress}%` }}
                                    >
                                        <div className="absolute top-0 right-0 bottom-0 w-full opacity-30 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.5)_50%,transparent_75%)] bg-[length:10px_10px]" />
                                    </div>
                                </div>
                                <p className="text-xs text-center text-wood-400 animate-pulse font-serif italic">
                                    {getProgressLabel()}
                                </p>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 h-6">
                                {status === 'error' && <Info size={16} className="text-red-400" />}
                                <p className={`text-sm ${status === 'error' ? 'text-red-300' : 'text-wood-200'}`}>
                                    {message || "Waiting for sheet music..."}
                                </p>
                            </div>
                        )}
                    </div>

                    <button 
                        onClick={handlePlayToggle}
                        disabled={!songData || status === 'analyzing'}
                        className={`
                            w-full py-4 rounded-lg font-serif text-xl font-bold flex items-center justify-center gap-3 transition-all
                            ${!songData || status === 'analyzing'
                                ? 'bg-wood-700 text-wood-500 cursor-not-allowed' 
                                : isPlaying 
                                    ? 'bg-wood-600 text-gold-300 hover:bg-wood-500 border border-gold-900' 
                                    : 'bg-gradient-to-r from-gold-600 to-gold-500 text-wood-900 hover:from-gold-500 hover:to-gold-400 shadow-[0_0_20px_rgba(251,192,45,0.3)]'
                            }
                        `}
                    >
                        {status === 'analyzing' ? (
                            <>
                                <Loader2 size={24} className="animate-spin" /> Processing...
                            </>
                        ) : isPlaying ? (
                            <>
                                <Square size={20} fill="currentColor" /> Stop Music Box
                            </>
                        ) : (
                            <>
                                <Play size={24} fill="currentColor" /> Wind Up & Play
                            </>
                        )}
                    </button>
                    
                    {!songData && status === 'idle' && (
                        <p className="text-center text-xs text-wood-500 mt-3">Upload an image to unlock the mechanism</p>
                    )}
                </div>
            </div>

            {/* Right: Music Box Visual */}
            <div className="flex flex-col items-center justify-center">
                 <MusicBoxDisplay isPlaying={isPlaying} songData={songData} activePitches={activePitches} />
                 
                 {/* Visual Grounding Reflection */}
                 <div className="w-3/4 h-4 bg-black/40 blur-xl rounded-[100%] mt-8"></div>
            </div>

        </div>
      </main>
    </div>
  );
}

export default App;
