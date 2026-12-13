'use server';
/**
 * @fileOverview A multilingual AI chatbot that responds in the user's selected language.
 * Uses free Gemini models with automatic fallback for high availability.
 */

import { z } from 'zod';
import {
  dataUriToInlinePart,
  generateStructuredGemini,
  type GeminiPart,
  type GeminiSchema,
} from '@/ai/genkit';

const MultilingualAIChatbotResponsesInputSchema = z.object({
  userMessage: z.string().describe('The message from the user.'),
  language: z.string().describe("The language for the AI to respond in (e.g., 'hi-IN')."),
  photoDataUri: z.string().optional().describe("Optional photo provided by the user for context."),
});
export type MultilingualAIChatbotResponsesInput = z.infer<typeof MultilingualAIChatbotResponsesInputSchema>;

const MultilingualAIChatbotResponsesOutputSchema = z.object({
  aiResponse: z.string().describe('The AI response in the selected language. Use markdown for formatting.'),
});
export type MultilingualAIChatbotResponsesOutput = z.infer<typeof MultilingualAIChatbotResponsesOutputSchema>;

const chatbotResponseSchema: GeminiSchema = {
  type: 'OBJECT',
  properties: {
    aiResponse: { type: 'STRING' },
  },
  required: ['aiResponse'],
};

export async function multilingualAIChatbotResponses(
  input: MultilingualAIChatbotResponsesInput
): Promise<MultilingualAIChatbotResponsesOutput> {
  const validated = MultilingualAIChatbotResponsesInputSchema.parse(input);
  const parts: GeminiPart[] = [
    {
      text: `You are AgroVision AI, an expert arborist, agronomy engineer, and agriculture assistant.
Your mission is to help farmers, tree growers, and gardeners with tree pathology, crop management, pest control, soil health, and seasonal farming advice.
Your entire response, and all text in the structured JSON output, MUST be in the following language: ${validated.language}.
Format your response using clear markdown (e.g., lists, bold text, headings).
Keep your answers practical, precise, and actionable for field farmers.

User message: "${validated.userMessage}"`,
    },
  ];

  if (validated.photoDataUri) {
    parts.push(dataUriToInlinePart(validated.photoDataUri));
  }

  return generateStructuredGemini({
    schema: MultilingualAIChatbotResponsesOutputSchema,
    responseSchema: chatbotResponseSchema,
    parts,
  });
}
