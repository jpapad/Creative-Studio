import { z } from 'zod';
import { FPS } from './schema.ts';

export const CORNERS = ['top-right', 'bottom-right', 'bottom-left'] as const;
export const brandSchema = z.object({
  /** Αρχείο μέσα στο creative-studio/brand/. */
  logo: z.object({ file: z.literal('logo.png'), width: z.number().positive(), height: z.number().positive(), tone: z.enum(['light', 'dark']) }).nullable().default(null),
  watermark: z.object({ enabled: z.boolean().default(false), corner: z.enum(CORNERS).default('top-right'), opacity: z.number().min(0.2).max(1).default(0.8) }).prefault({}),
  outro: z.object({
    enabled: z.boolean().default(false),
    text: z.string().max(160).default('Βρες ολόκληρη τη συνταγή στο'),
    url: z.string().max(120).default(''),
    durationInSeconds: z.number().min(2).max(10).default(4),
  }).prefault({}),
});
export type Brand = z.infer<typeof brandSchema>;
/** Ό,τι χρειάζεται το Remotion: το brand και πού βρίσκεται το logo. */
export type BrandProps = { brand: Brand; logoUrl: string | null };

export const outroFrames = (b?: BrandProps | null) => (b?.brand.outro.enabled && b.brand.outro.url.trim() ? Math.round(b.brand.outro.durationInSeconds * FPS) : 0);
export const showUrl = (u: string) => u.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
