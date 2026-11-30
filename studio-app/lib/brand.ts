import { z } from 'zod';
import { BUMPER_SECONDS, introSchema, outroSchema } from './bumpers.ts';

export const CORNERS = ['top-right', 'bottom-right', 'bottom-left'] as const;
const shape = z.object({
  /** Αρχείο μέσα στο creative-studio/brand/. */
  logo: z.object({ file: z.literal('logo.png'), width: z.number().positive(), height: z.number().positive(), tone: z.enum(['light', 'dark']) }).nullable().default(null),
  watermark: z.object({ enabled: z.boolean().default(false), corner: z.enum(CORNERS).default('top-right'), opacity: z.number().min(0.2).max(1).default(0.8) }).prefault({}),
  /** Defaults για όλα τα projects. Ό,τι λείπει παίρνει την τιμή του lib/bumpers.ts. */
  introConfig: introSchema.partial().default({}),
  outroConfig: outroSchema.partial().default({}),
});
/** Παλιά brand.json είχαν outro { enabled, text, url, durationInSeconds }. */
function migrate(raw: unknown) {
  if (typeof raw !== 'object' || raw === null) return raw;
  const { outro, ...rest } = raw as Record<string, any>;
  if (!outro || rest.outroConfig) return rest;
  const seconds = Math.min(BUMPER_SECONDS.max, Math.max(BUMPER_SECONDS.min, Number(outro.durationInSeconds) || 4));
  return { ...rest, outroConfig: { enabled: !!outro.enabled && !!String(outro.url ?? '').trim(), template: 'recipe-cta', durationSeconds: seconds, headline: String(outro.text ?? ''), urlText: String(outro.url ?? '') } };
}
export const brandSchema = z.preprocess(migrate, shape);
export type Brand = z.infer<typeof shape>;
/** Ό,τι χρειάζεται το Remotion: το brand και πού βρίσκεται το logo. */
export type BrandProps = { brand: Brand; logoUrl: string | null };
