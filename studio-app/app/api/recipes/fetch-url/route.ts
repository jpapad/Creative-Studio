import { z } from 'zod';
import { route } from '@/lib/http';
import { importRecipe } from '@/lib/recipe-import';
import { UserError } from '@/lib/store';
export const dynamic = 'force-dynamic';

const body = z.object({ url: z.string().trim().min(1).max(2048) });

export const POST = route(async (req) => {
  const r = body.safeParse(await req.json());
  if (!r.success) throw new UserError('Βάλε το URL της συνταγής', 400);
  return importRecipe(r.data.url, req.signal);
});
