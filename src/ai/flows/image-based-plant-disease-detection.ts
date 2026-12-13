'use server';
/**
 * @fileOverview Advanced AI Pathology flow to handle image-based plant & tree disease detection.
 * Supports tree-specific pathology (bark, trunk, roots, gummosis, blights, canopy dieback, wilts) and field crops.
 */

import { z } from 'zod';
import {
  dataUriToInlinePart,
  generateStructuredGemini,
  type GeminiSchema,
} from '@/ai/genkit';

const TreatmentSchema = z.object({
  productName: z.string().describe('The specific brand or chemical name of the product.'),
  instructions: z.string().describe('Detailed instructions on how to apply the treatment.'),
  link: z.string().describe('A search or purchase URL where the product can be found.'),
});

const CareTimelineSchema = z.object({
  immediateAction: z.string().describe('Actions to take within the first 24-48 hours.'),
  shortTermCare: z.string().describe('Care routine for the next 1-2 weeks.'),
  longTermPrevention: z.string().describe('Long-term maintenance to prevent recurrence.'),
});

const ImageBasedPlantDiseaseDetectionInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a plant or tree, as a data URI ('data:<mimetype>;base64,<encoded_data>')"
    ),
  language: z.string().describe("The language for the AI to respond in (e.g., 'hi-IN', 'en-IN')."),
  specimenType: z.enum(['tree', 'crop', 'auto']).optional().describe("Hint for the specimen type."),
});
export type ImageBasedPlantDiseaseDetectionInput = z.infer<typeof ImageBasedPlantDiseaseDetectionInputSchema>;

const ImageBasedPlantDiseaseDetectionOutputSchema = z.object({
  plantName: z.string().describe('The identified name of the plant or tree species.'),
  diseaseName: z.string().describe('The name of the disease or pest. If healthy, state "Healthy".'),
  confidenceScore: z.string().catch('90%').describe('Estimated confidence score of diagnosis (e.g. "95%").'),
  severityLevel: z.enum(['Low', 'Moderate', 'High', 'Critical', 'None (Healthy)']).catch('Moderate').describe('Severity level of the condition.'),
  affectedParts: z.array(z.string()).catch([]).describe('List of affected specimen parts (e.g. Bark, Leaves, Trunk, Canopy, Fruit, Roots).'),
  contagionRisk: z.boolean().catch(false).describe('Whether this disease or pest is contagious to nearby trees or plants.'),
  symptoms: z.string().describe('Detailed paragraph describing visible symptoms on leaves, bark, trunk, stems, or fruit.'),
  causes: z.string().describe('Detailed explanation of potential causes (fungal, bacterial, viral, nutrient deficiency, pest).'),
  organicTreatments: z.array(TreatmentSchema).catch([]).describe('List of organic & biological treatment options with verified product search links.'),
  chemicalTreatments: z.array(TreatmentSchema).catch([]).describe('List of chemical treatment options with verified product search links.'),
  careTimeline: CareTimelineSchema.describe('Step-by-step care timeline (Immediate, 1-2 Weeks, Long-Term).'),
  prevention: z.string().describe('Paragraph with tips to prevent disease or maintain tree and crop health.'),
});
export type ImageBasedPlantDiseaseDetectionOutput = z.infer<typeof ImageBasedPlantDiseaseDetectionOutputSchema>;

const treatmentGeminiSchema: GeminiSchema = {
  type: 'OBJECT',
  properties: {
    productName: { type: 'STRING' },
    instructions: { type: 'STRING' },
    link: { type: 'STRING' },
  },
  required: ['productName', 'instructions', 'link'],
};

const detectionResponseSchema: GeminiSchema = {
  type: 'OBJECT',
  properties: {
    plantName: { type: 'STRING' },
    diseaseName: { type: 'STRING' },
    confidenceScore: { type: 'STRING' },
    severityLevel: {
      type: 'STRING',
      enum: ['Low', 'Moderate', 'High', 'Critical', 'None (Healthy)'],
    },
    affectedParts: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    contagionRisk: { type: 'BOOLEAN' },
    symptoms: { type: 'STRING' },
    causes: { type: 'STRING' },
    organicTreatments: {
      type: 'ARRAY',
      items: treatmentGeminiSchema,
    },
    chemicalTreatments: {
      type: 'ARRAY',
      items: treatmentGeminiSchema,
    },
    careTimeline: {
      type: 'OBJECT',
      properties: {
        immediateAction: { type: 'STRING' },
        shortTermCare: { type: 'STRING' },
        longTermPrevention: { type: 'STRING' },
      },
      required: ['immediateAction', 'shortTermCare', 'longTermPrevention'],
    },
    prevention: { type: 'STRING' },
  },
  required: [
    'plantName',
    'diseaseName',
    'confidenceScore',
    'severityLevel',
    'affectedParts',
    'contagionRisk',
    'symptoms',
    'causes',
    'organicTreatments',
    'chemicalTreatments',
    'careTimeline',
    'prevention',
  ],
};

export async function imageBasedPlantDiseaseDetection(
  input: ImageBasedPlantDiseaseDetectionInput
): Promise<ImageBasedPlantDiseaseDetectionOutput> {
  const validated = ImageBasedPlantDiseaseDetectionInputSchema.parse(input);
  const specimenContext =
    validated.specimenType === 'tree'
      ? 'Focus specifically on arboriculture, tree pathology (bark, trunk, roots, canopy, gummosis, wood rot, blights, rusts).'
      : 'Focus on crop pathology and plant health.';

  return generateStructuredGemini({
    schema: ImageBasedPlantDiseaseDetectionOutputSchema,
    responseSchema: detectionResponseSchema,
    parts: [
      {
        text: `You are a world-class senior arborist and plant pathologist specializing in agricultural crops and tree pathology.
Your analysis must be precise, actionable, and comprehensive. ${specimenContext}

STRICT LANGUAGE REQUIREMENT: Your entire response, including all text values in the structured JSON output, MUST be written in the specified user language: ${validated.language}. Translate technical terms clearly into ${validated.language}. Keep the JSON field names and severityLevel enum value ('Low', 'Moderate', 'High', 'Critical', or 'None (Healthy)') exact as defined by the schema.

Analyze the provided image of a tree, bark, leaf, fruit, or plant.

Diagnostic Instructions:
1. Identify the exact species of tree or plant (plantName).
2. Identify the specific disease, fungal infection, bacterial blight, pest infestation, or physiological disorder (diseaseName). If healthy, specify "Healthy" (translated).
3. Provide a confidence estimate (confidenceScore), e.g. "95%".
4. Evaluate severity (severityLevel): 'Low', 'Moderate', 'High', 'Critical', or 'None (Healthy)'.
5. Identify affected parts (affectedParts): e.g., ["Bark", "Canopy", "Leaves", "Trunk", "Roots", "Fruit"].
6. Indicate if contagious (contagionRisk): true/false.
7. Detail symptoms (symptoms), causes (causes), organic treatments (organicTreatments), chemical treatments (chemicalTreatments), care timeline (careTimeline), and prevention (prevention).
8. For treatment links, generate a valid search link format like "https://www.google.com/search?q=" followed by the product name URL encoded so the farmer can easily click and find real suppliers.

Respond strictly in structured JSON according to the schema in ${validated.language}.`,
      },
      dataUriToInlinePart(validated.photoDataUri),
    ],
  });
}
