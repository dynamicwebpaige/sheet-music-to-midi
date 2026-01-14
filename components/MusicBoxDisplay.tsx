import React, { useMemo } from 'react';
import { SongData } from '../types';

interface MusicBoxDisplayProps {
  isPlaying: boolean;
  songData: SongData | null;
  activePitches: string[];
}

const MusicBoxDisplay: React.FC<MusicBoxDisplayProps> = ({ isPlaying, songData, activePitches }) => {
  
  // Helper to map a pitch (e.g. "C4", "F#5") to a tooth index (0-19)
  // This creates a consistent mapping where lower notes are on the left, higher on right.
  const getToothIndex = (pitch: string) => {
     try {
         // Simple parsing of scientific notation
         const note = pitch.charAt(0).toUpperCase();
         const octaveStr = pitch.slice(-1);
         const octave = parseInt(octaveStr);
         
         const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
         let val = notes.indexOf(note);
         if (val === -1) val = 0; // Fallback
         
         // Calculate a rough linear value
         const absValue = (octave * 7) + val; 
         
         // Map a range of about 3 octaves (C3 to C6 is roughly indices 21 to 42 in this logic)
         // We want to map roughly 21 -> 0 and 42 -> 19
         const min = 21; // C3
         const max = 45; // C6
         
         let index = Math.floor(((absValue - min) / (max - min)) * 20);
         
         // Clamp
         if (index < 0) index = 0;
         if (index > 19) index = 19;
         
         return index;
     } catch (e) {
         return 0;
     }
  };

  const activeIndices = useMemo(() => {
      return new Set(activePitches.map(getToothIndex));
  }, [activePitches]);

  return (
    <div className="relative w-full max-w-md mx-auto aspect-square perspective-1000">
      {/* Box Lid/Frame Background */}
      <div className="absolute inset-0 bg-wood-800 rounded-xl shadow-2xl border-8 border-wood-600 flex items-center justify-center overflow-hidden">
        
        {/* Decorative Corner Inlays */}
        <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-gold-400 rounded-tl-lg opacity-60"></div>
        <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-gold-400 rounded-tr-lg opacity-60"></div>
        <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-gold-400 rounded-bl-lg opacity-60"></div>
        <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-gold-400 rounded-br-lg opacity-60"></div>

        {/* Inner Chamber (Darker) */}
        <div className="relative w-4/5 h-4/5 bg-wood-900 rounded-lg inner-shadow shadow-[inset_0_0_40px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center border border-wood-700">
            
            {/* The Cylinder (Animated) */}
            <div className="relative w-full h-32 flex items-center justify-center my-4">
                {/* Axle */}
                <div className="absolute w-full h-2 bg-gradient-to-b from-gray-400 to-gray-600 z-0"></div>
                
                {/* Drum */}
                <div 
                  className={`
                    w-3/4 h-24 bg-gradient-to-r from-gold-600 via-gold-300 to-gold-700 
                    rounded-lg shadow-lg z-10 flex items-center justify-center 
                    border-y-4 border-gold-800 relative overflow-hidden
                    ${isPlaying ? 'animate-spin-slow' : ''}
                  `}
                  style={{ 
                    animationDuration: isPlaying ? '4s' : '0s', 
                    animationTimingFunction: 'linear',
                    backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 10px, rgba(0,0,0,0.1) 10px, rgba(0,0,0,0.1) 12px)' 
                  }}
                >
                    {/* Pins on the drum - decorative */}
                    <div className="absolute inset-0 opacity-50" style={{ 
                        backgroundImage: 'radial-gradient(circle, #3e2723 1px, transparent 1px)',
                        backgroundSize: '15px 15px'
                    }}></div>
                </div>

                {/* Comb (Teeth) */}
                <div className="absolute bottom-[-10px] w-3/4 h-8 flex justify-center space-x-[2px] z-20">
                    {Array.from({ length: 20 }).map((_, i) => {
                        const isActive = activeIndices.has(i);
                        return (
                            <div 
                                key={i} 
                                className={`
                                    w-2 rounded-b-sm h-full shadow-md transform origin-top transition-transform duration-100
                                    ${isActive 
                                        ? 'bg-gold-200 scale-y-110 translate-y-1' 
                                        : 'bg-gradient-to-b from-gray-300 to-gray-500'
                                    }
                                `}
                            ></div>
                        );
                    })}
                </div>
            </div>

            {/* Gears */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center space-y-[-10px] opacity-80">
                 <Gear size={40} speed="4s" reverse={false} isPlaying={isPlaying} />
                 <Gear size={30} speed="3s" reverse={true} isPlaying={isPlaying} />
            </div>

            {/* Song Title Plate */}
            <div className="mt-8 px-6 py-2 bg-gold-200 text-wood-900 font-serif text-center rounded shadow-inner border border-gold-500 min-w-[50%]">
                <p className="text-sm uppercase tracking-widest text-wood-800 opacity-70 text-xs mb-1">Now Playing</p>
                <h3 className="font-bold truncate max-w-[200px]">{songData?.title || "Waiting for Music..."}</h3>
            </div>
        </div>
      </div>
    </div>
  );
};

const Gear: React.FC<{ size: number, speed: string, reverse: boolean, isPlaying: boolean }> = ({ size, speed, reverse, isPlaying }) => {
    return (
        <div 
            className={`text-gold-500 ${isPlaying ? (reverse ? 'animate-gear-spin-reverse' : 'animate-gear-spin') : ''}`}
            style={{ width: size, height: size, animationDuration: speed }}
        >
             <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z" />
             </svg>
        </div>
    )
}

export default MusicBoxDisplay;
