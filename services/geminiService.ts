import { GoogleGenAI, Type, Schema } from "@google/genai";
import { SongData } from "../types";

const PROMPT = `
Analyze this image of sheet music strictly and accurately.
I need a JSON representation of the music to play it back in a music box app.

Tasks:
1. Identify the likely Tempo (BPM). If not specified, estimate based on the style (e.g., 100).
2. Identify the Title if visible, otherwise create a descriptive name.
3. Extract ALL notes. For each note, provide:
   - "pitch": The scientific pitch notation (e.g., "C4", "Bb3", "F#5").
   - "startBeat": The start time of the note in beats (float), where the first beat is 0.
   - "duration": The duration of the note in beats (float). e.g., quarter note = 1.0, eighth = 0.5.

Handle chords by giving notes the same "startBeat".
Return valid JSON only.
`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    tempo: { type: Type.NUMBER },
    notes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          pitch: { type: Type.STRING },
          startBeat: { type: Type.NUMBER },
          duration: { type: Type.NUMBER },
        },
        required: ["pitch", "startBeat", "duration"],
      },
    },
  },
  required: ["title", "tempo", "notes"],
};

export const analyzeSheetMusic = async (base64Image: string): Promise<SongData> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please check your environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", // Flash is generally good for OCR/transcription tasks
      contents: {
        parts: [
          { inlineData: { mimeType: "image/png", data: cleanBase64 } },
          { text: PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const text = response.text;
    if (!text) {
        throw new Error("No response from Gemini.");
    }
    
    const data = JSON.parse(text) as SongData;
    return data;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};
