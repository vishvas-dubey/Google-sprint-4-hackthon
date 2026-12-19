import { GoogleGenAI } from '@google/genai';
import { env, isGeminiConfigured } from './env.js';

let client: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return client;
}

export function getGeminiModelName(): string {
  return env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
}

export function getGeminiStatus() {
  return {
    configured: isGeminiConfigured(),
    model: getGeminiModelName(),
  };
}
