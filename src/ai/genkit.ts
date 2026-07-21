
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [
    googleAI({ apiKey: process.env.GEMINI_API_KEY }),
  ],
});

export async function runWithRotatedKeys<T>(
  fn: (aiInstance: typeof ai) => Promise<T>
): Promise<T> {
  return fn(ai);
}
