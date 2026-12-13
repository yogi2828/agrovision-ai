import { z } from 'zod';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export const FREE_GEMINI_MODELS = [
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
  'gemini-3.1-flash-lite-preview',
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
] as const;

export type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface GeminiSchema {
  type: 'OBJECT' | 'ARRAY' | 'STRING' | 'BOOLEAN' | 'NUMBER' | 'INTEGER';
  description?: string;
  enum?: string[];
  items?: GeminiSchema;
  properties?: Record<string, GeminiSchema>;
  required?: string[];
}

export function dataUriToInlinePart(dataUri: string): GeminiPart {
  const match = dataUri.match(/^data:([^;]+);base64,([\s\S]+)$/);
  if (match) {
    return {
      inlineData: {
        mimeType: match[1],
        data: match[2],
      },
    };
  }
  return {
    inlineData: {
      mimeType: 'image/jpeg',
      data: dataUri,
    },
  };
}

function getApiKeys(): string[] {
  const raw = [process.env.GEMINI_API_KEYS, process.env.GEMINI_API_KEY]
    .filter(Boolean)
    .join(',');
  const keys = raw
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  return Array.from(new Set(keys));
}

function extractJsonText(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Model response was not valid JSON.');
  }
}

export async function generateStructuredGemini<T>(options: {
  parts: GeminiPart[];
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  responseSchema: GeminiSchema;
  models?: readonly string[];
}): Promise<T> {
  const keys = getApiKeys();
  if (keys.length === 0) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set GEMINI_API_KEY in your .env file.'
    );
  }

  const models = options.models ?? FREE_GEMINI_MODELS;
  const errors: string[] = [];

  for (const model of models) {
    for (const apiKey of keys) {
      try {
        const res = await fetch(
          `${GEMINI_API_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: options.parts }],
              generationConfig: {
                responseMimeType: 'application/json',
                responseSchema: options.responseSchema,
              },
            }),
            signal: AbortSignal.timeout(25000),
          }
        );

        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          errors.push(`${model} (${res.status}): ${errBody.slice(0, 200)}`);
          continue;
        }

        const payload = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };

        const text = payload?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim();

        if (!text) {
          errors.push(`${model}: empty response from Gemini API`);
          continue;
        }

        const parsed = extractJsonText(text);
        return options.schema.parse(parsed);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`${model}: ${message}`);
      }
    }
  }

  throw new Error(`All Gemini models failed: ${errors.join(' | ')}`);
}
