'use server';
/**
 * @fileOverview An AI agent that dynamically expands on predefined questions in the chatbot.
 * Uses gemini-2.0-flash for high performance and low latency.
 */

import { ai, runWithRotatedKeys } from '@/ai/genkit';
import { z } from 'genkit';

const ExpandFAQInputSchema = z.object({
  question: z.string().describe('The predefined question selected by the user.'),
  language: z.string().describe("The language for the AI to respond in."),
});
export type ExpandFAQInput = z.infer<typeof ExpandFAQInputSchema>;

const ExpandFAQOutputSchema = z.object({
  expandedAnswer: z.string().describe('The AI-expanded answer to the predefined question.'),
});
export type ExpandFAQOutput = z.infer<typeof ExpandFAQOutputSchema>;

export async function expandFAQ(input: ExpandFAQInput): Promise<ExpandFAQOutput> {
  return runWithRotatedKeys(async (aiInstance) => {
    const response = await aiInstance.generate({
      model: 'googleai/gemini-2.5-flash',
      output: {
        schema: ExpandFAQOutputSchema,
      },
      prompt: `You are AgroVision AI, an expert arborist and agricultural advisor.
Provide a clear, detailed, and structured answer to the following predefined user question:
"${input.question}"

Your entire response MUST be in the user's requested language: ${input.language}. 
Use markdown formatting (bullet points, bold text) for optimal readability.`
    });

    if (!response.output) {
      throw new Error("No output received from the Gemini model");
    }
    return response.output;
  });
}
