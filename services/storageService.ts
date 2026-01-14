import { SongData } from "../types";

const STORAGE_KEY = 'melodybox_library';

export const getLibrary = (): SongData[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to load library", e);
    return [];
  }
};

export const saveSongToLibrary = (song: SongData): SongData[] => {
  const library = getLibrary();
  
  // Create a new object with ID if missing
  const newSong = {
    ...song,
    id: song.id || crypto.randomUUID(),
    date: song.date || Date.now()
  };

  // Check for duplicates (simple title check to avoid spamming the same song)
  const exists = library.find(s => s.title === newSong.title && s.notes.length === newSong.notes.length);
  if (exists) {
      return library;
  }

  const updatedLibrary = [newSong, ...library];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedLibrary));
  return updatedLibrary;
};

export const deleteSongFromLibrary = (id: string): SongData[] => {
  const library = getLibrary();
  // Fix: Corrected typo 'constupdatedLibrary' to 'const updatedLibrary'
  const updatedLibrary = library.filter(s => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedLibrary));
  return updatedLibrary;
};