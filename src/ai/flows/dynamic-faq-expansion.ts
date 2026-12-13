'use server';
/**
 * @fileOverview An AI agent that dynamically expands on predefined questions in the chatbot.
 * Uses free Gemini models with automatic fallback for high performance and low latency.
 */

import { z } from 'zod';
import { generateStructuredGemini, type GeminiSchema } from '@/ai/genkit';

const ExpandFAQInputSchema = z.object({
  question: z.string().describe('The predefined question selected by the user.'),
  language: z.string().describe("The language for the AI to respond in."),
});
export type ExpandFAQInput = z.infer<typeof ExpandFAQInputSchema>;

const ExpandFAQOutputSchema = z.object({
  expandedAnswer: z.string().describe('The AI-expanded answer to the predefined question.'),
});
export type ExpandFAQOutput = z.infer<typeof ExpandFAQOutputSchema>;

const faqResponseSchema: GeminiSchema = {
  type: 'OBJECT',
  properties: {
    expandedAnswer: { type: 'STRING' },
  },
  required: ['expandedAnswer'],
};

export async function expandFAQ(input: ExpandFAQInput): Promise<ExpandFAQOutput> {
  const validated = ExpandFAQInputSchema.parse(input);

  return generateStructuredGemini({
    schema: ExpandFAQOutputSchema,
    responseSchema: faqResponseSchema,
    parts: [
      {
        text: `You are AgroVision AI, an expert arborist and agricultural advisor.
Provide a clear, detailed, and structured answer to the following predefined user question:
"${validated.question}"

Your entire response MUST be in the user's requested language: ${validated.language}.
Use markdown formatting (bullet points, bold text) for optimal readability.`,
      },
    ],
  });
}
