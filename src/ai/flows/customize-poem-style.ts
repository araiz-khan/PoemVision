'use server';

/**
 * @fileOverview Poem style customization AI agent.
 *
 * - generateStyledPoem - A function that generates a poem with a specified style.
 * - GenerateStyledPoemInput - The input type for the generateStyledPoem function.
 * - GenerateStyledPoemOutput - The return type for the generateStyledPoem function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateStyledPoemInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      'A photo to inspire the poem, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
  poemStyle: z
    .string()
    .describe(
      'The desired style of the poem (e.g., haiku, sonnet, free verse).'
    ),
});
export type GenerateStyledPoemInput = z.infer<typeof GenerateStyledPoemInputSchema>;

const GenerateStyledPoemOutputSchema = z.object({
  poem: z.string().describe('The generated poem in the specified style.'),
});
export type GenerateStyledPoemOutput = z.infer<typeof GenerateStyledPoemOutputSchema>;

export async function generateStyledPoem(
  input: GenerateStyledPoemInput
): Promise<GenerateStyledPoemOutput> {
  return generateStyledPoemFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateStyledPoemPrompt',
  input: {schema: GenerateStyledPoemInputSchema},
  output: {schema: GenerateStyledPoemOutputSchema},
  prompt: `You are a poet specializing in creating poems based on images.

  Create a poem inspired by the following image. The poem should be in the style of {{{poemStyle}}}.
  Use the following as the primary source of information about the image:
  Photo: {{media url=photoDataUri}}
  
  Output only the poem. Do not include any introductory or concluding remarks.
  `,
});

const generateStyledPoemFlow = ai.defineFlow(
  {
    name: 'generateStyledPoemFlow',
    inputSchema: GenerateStyledPoemInputSchema,
    outputSchema: GenerateStyledPoemOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
