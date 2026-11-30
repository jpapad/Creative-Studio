import { z } from 'zod';
import { safeUrl } from '@/lib/bumpers';
import { generateProject, provider } from '@/lib/generate';
import { route } from '@/lib/http';
import { ASPECTS, PRESET_IDS } from '@/lib/schema';
import { UserError } from '@/lib/store';
export const dynamic = 'force-dynamic';

const body = z.object({
  title: z.string().trim().min(1, 'Γράψε τίτλο').max(120, 'Ο τίτλος είναι πολύ μεγάλος'),
  preset: z.enum(PRESET_IDS), aspectRatio: z.enum(ASPECTS),
  source: z.string().trim().min(20, 'Επικόλλησε τη συνταγή ή περίγραψε το θέμα (τουλάχιστον 20 χαρακτήρες)').max(40_000, 'Το κείμενο ξεπερνά τους 40.000 χαρακτήρες'),
  recipeUrl: z.string().max(2048).default(''),
});

export const GET = route(async () => ({ provider: await provider() }));
export const POST = route(async (req) => {
  const r = body.safeParse(await req.json());
  if (!r.success) throw new UserError(r.error.issues[0].message);
  return generateProject({ ...r.data, recipeUrl: safeUrl(r.data.recipeUrl) ?? undefined }, req.signal);
});
