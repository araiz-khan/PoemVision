import { config } from 'dotenv';
config();

import '@/ai/flows/curate-image-region-for-poem.ts';
import '@/ai/flows/generate-poem-from-image.ts';
import '@/ai/flows/customize-poem-style.ts';