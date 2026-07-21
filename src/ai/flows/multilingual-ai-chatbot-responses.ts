'use server';
/**
 * @fileOverview A multilingual AI chatbot that responds in the user's selected language.
 * Uses gemini-2.0-flash for ultra-fast response generation.
 */

import { ai, runWithRotatedKeys } from '@/ai/genkit';
import { z } from 'genkit';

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

export async function multilingualAIChatbotResponses(
  input: MultilingualAIChatbotResponsesInput
): Promise<MultilingualAIChatbotResponsesOutput> {
  return runWithRotatedKeys(async (aiInstance) => {
    const promptParts: Array<{ text: string } | { media: { url: string; contentType: string } }> = [
      {
        text: `You are AgroVision AI, an expert arborist, agronomy engineer, and agriculture assistant. 
Your mission is to help farmers, tree growers, and gardeners with tree pathology, crop management, pest control, soil health, and seasonal farming advice.
Your entire response, and all text in the structured JSON output, MUST be in the following language: ${input.language}. 
Format your response using clear markdown (e.g., lists, bold text, headings).
Keep your answers practical, precise, and actionable for field farmers.

User message: "${input.userMessage}"`
      }
    ];

    if (input.photoDataUri) {
      const match = input.photoDataUri.match(/^data:([^;]+);base64,/);
      const contentType = match ? match[1] : 'image/jpeg';
      promptParts.push({
        media: {
          url: input.photoDataUri,
          contentType: contentType,
        }
      });
    }

    const response = await aiInstance.generate({
      model: 'googleai/gemini-2.5-flash',
      output: {
        schema: MultilingualAIChatbotResponsesOutputSchema,
      },
      prompt: promptParts,
    });

    if (!response.output) {
      throw new Error("No output received from the Gemini model");
    }
    return response.output;
  });
}
