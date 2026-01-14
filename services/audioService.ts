import * as Tone from "tone";
import { SongData } from "../types";

let synth: Tone.PolySynth | null = null;
let sequence: Tone.Part | null = null;

export const initAudio = async () => {
  await Tone.start();
  if (!synth) {
    // Music box sound design: Simple sine/triangle with a pluck-like envelope
    synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: "triangle", // Triangle gives a bit more body than sine, good for "wood" resonance
      },
      envelope: {
        attack: 0.005,
        decay: 0.3,
        sustain: 0.1,
        release: 1.2,
      },
      volume: -10, // Default volume
    }).toDestination();
    
    // Add a reverb to simulate the box chamber
    const reverb = new Tone.Reverb({
        decay: 2.5,
        preDelay: 0.1
    }).toDestination();
    
    synth.connect(reverb);
  }
};

export const playSong = async (
    song: SongData, 
    onComplete?: () => void,
    onNotePlay?: (note: string) => void
) => {
  if (!synth) await initAudio();

  stopSong(); // Clear previous song

  Tone.Transport.bpm.value = song.tempo;
  
  const events = song.notes.map(n => ({
    time: n.startBeat * (60 / song.tempo),
    note: n.pitch,
    duration: n.duration * (60 / song.tempo) * 0.8,
    velocity: 0.6 + Math.random() * 0.2
  }));

  const part = new Tone.Part((time, value) => {
    if (synth) {
        synth.triggerAttackRelease(value.note, value.duration, time, value.velocity);
        
        // Sync visual animation
        if (onNotePlay) {
            Tone.Draw.schedule(() => {
                onNotePlay(value.note);
            }, time);
        }
    }
  }, events);

  sequence = part;
  sequence.start(0);

  // Calculate total duration to stop transport or trigger complete
  const lastNote = song.notes.reduce((prev, current) => 
    (prev.startBeat + prev.duration > current.startBeat + current.duration) ? prev : current
  , song.notes[0]);
  
  const endTime = (lastNote.startBeat + lastNote.duration) * (60 / song.tempo) + 2; // +2s buffer

  Tone.Transport.start();

  // Schedule cleanup/callback
  Tone.Transport.scheduleOnce(() => {
    stopSong();
    if (onComplete) onComplete();
  }, endTime);
};

export const stopSong = () => {
  Tone.Transport.stop();
  Tone.Transport.cancel(); // Clear all scheduled events
  if (sequence) {
    sequence.dispose();
    sequence = null;
  }
};

export const isPlaying = () => {
    return Tone.Transport.state === "started";
}
