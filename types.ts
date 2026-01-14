export interface NoteEvent {
  pitch: string;       // e.g., "C4", "F#5"
  startBeat: number;   // Start time in beats (float)
  duration: number;    // Duration in beats (float)
  velocity?: number;   // 0-1
}

export interface SongData {
  id?: string;         // Unique ID for storage
  date?: number;       // Timestamp
  title: string;
  tempo: number;       // BPM
  notes: NoteEvent[];
}

export interface AnalysisStatus {
  status: 'idle' | 'uploading' | 'analyzing' | 'ready' | 'playing' | 'error';
  message?: string;
}
