'use server';

/**
 * @fileOverview A flow to curate a specific region of an image for poem generation.
 *
 * - curateImageRegionForPoem - A function that curates a region of an image based on user-defined coordinates.
 * - CurateImageRegionForPoemInput - The input type for the curateImageRegionForPoem function.
 * - CurateImageRegionForPoemOutput - The return type for the curateImageRegionForPoem function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CurateImageRegionForPoemInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      'A photo, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
    ),
  x: z.number().describe('The x-coordinate of the top-left corner of the region.'),
  y: z.number().describe('The y-coordinate of the top-left corner of the region.'),
  width: z.number().describe('The width of the region.'),
  height: z.number().describe('The height of the region.'),
});
export type CurateImageRegionForPoemInput = z.infer<
  typeof CurateImageRegionForPoemInputSchema
>;

const CurateImageRegionForPoemOutputSchema = z.object({
  curatedPhotoDataUri: z
    .string()
    .describe(
      'A curated photo region, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
    ),
});
export type CurateImageRegionForPoemOutput = z.infer<
  typeof CurateImageRegionForPoemOutputSchema
>;

export async function curateImageRegionForPoem(
  input: CurateImageRegionForPoemInput
): Promise<CurateImageRegionForPoemOutput> {
  return curateImageRegionForPoemFlow(input);
}

const curateImageRegionForPoemFlow = ai.defineFlow(
  {
    name: 'curateImageRegionForPoemFlow',
    inputSchema: CurateImageRegionForPoemInputSchema,
    outputSchema: CurateImageRegionForPoemOutputSchema,
  },
  async input => {
    const {
      photoDataUri,
      x,
      y,
      width,
      height,
    } = input;

    // Extract the image type from the data URI
    const mimeTypeMatch = photoDataUri.match(/^data:(.*?);base64,/);
    const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/png'; // Default to PNG if not found

    // Decode the base64 image data
    const base64Data = photoDataUri.replace(/^data:.*?;base64,/, '');
    const imageBuffer = Buffer.from(base64Data, 'base64');

    // Use the sharp library to crop the image
    const sharp = (await import('sharp')).default;
    const croppedImageBuffer = await sharp(imageBuffer)
      .extract({
        left: Math.round(x),
        top: Math.round(y),
        width: Math.round(width),
        height: Math.round(height),
      })
      .toBuffer();

    // Encode the cropped image back to base64
    const curatedPhotoDataUri = `data:${mimeType};base64,${croppedImageBuffer.toString('base64')}`;

    return {
      curatedPhotoDataUri,
    };
  }
);
