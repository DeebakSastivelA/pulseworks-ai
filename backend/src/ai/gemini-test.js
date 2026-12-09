import {GoogleGenAI} from '@google/genai';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const ai = GEMINI_API_KEY
  ? new GoogleGenAI({apiKey: GEMINI_API_KEY})
  : null;

export async function analyzeContent(content) {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: content
  });
  return response.text;
}