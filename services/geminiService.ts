import { GoogleGenAI, Type } from "@google/genai";
import { Caption } from "../types";

/**
 * Safely retrieves the API key. 
 * Note: For static deployments on Netlify without a build tool (like Vite), 
 * process.env is usually shimmed or the key is injected.
 */
const getApiKey = () => {
  // Check common injection points for Netlify/Frontend environments
  const key = process.env.API_KEY || (window as any)._env_?.API_KEY;
  
  if (!key || key === "undefined") {
    console.error("AHA STUDIO: API Key missing.");
    throw new Error(
      "API Key not found. Please ensure you have added 'API_KEY' to your Netlify Environment Variables (Site Settings > Environment variables) and re-deployed."
    );
  }
  return key;
};

export async function transcribeAudio(audioBase64: string, signal?: AbortSignal): Promise<Caption[]> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  const prompt = `Transcribe the following audio accurately. 
  Return the results as a JSON array of objects with "id", "start", "end", and "text". 
  "start" and "end" should be in seconds (numbers). 
  Break the transcription into logical subtitle chunks (approx 3-7 words per chunk).`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: audioBase64, mimeType: "audio/wav" } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            start: { type: Type.NUMBER },
            end: { type: Type.NUMBER },
            text: { type: Type.STRING },
          },
          required: ["id", "start", "end", "text"]
        }
      }
    }
  });

  if (signal?.aborted) throw new Error("AbortError");
  
  const text = response.text;
  if (!text) return [];
  return JSON.parse(text);
}

export async function translateCaptions(captions: Caption[], targetLang: string, signal?: AbortSignal): Promise<Caption[]> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  const prompt = `Translate the following video captions into ${targetLang}. 
  Maintain the exact same "id", "start", and "end" values. 
  Only translate the "text" field. 
  Return as a valid JSON array.
  
  Captions: ${JSON.stringify(captions)}`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            start: { type: Type.NUMBER },
            end: { type: Type.NUMBER },
            text: { type: Type.STRING },
          },
          required: ["id", "start", "end", "text"]
        }
      }
    }
  });

  if (signal?.aborted) throw new Error("AbortError");
  
  const text = response.text;
  if (!text) return captions;
  return JSON.parse(text);
}

export async function generateSpeech(text: string, signal?: AbortSignal): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Read this script naturally and clearly: ${text}` }] }],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Kore" }
        }
      }
    }
  });

  if (signal?.aborted) throw new Error("AbortError");

  const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!audioData) throw new Error("Failed to generate speech");
  
  return audioData;
}
