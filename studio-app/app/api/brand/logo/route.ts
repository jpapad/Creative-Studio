import fs from 'node:fs/promises';
import { LOGO, removeLogo, saveLogo } from '@/lib/brand-store';
import { route } from '@/lib/http';
import { UserError } from '@/lib/store';
import { stream } from '@/lib/stream';
export const dynamic = 'force-dynamic';
export const GET = route(async (req) => stream(req, LOGO, (await fs.stat(LOGO).catch(() => { throw new UserError('Δεν υπάρχει logo', 404); })).size));
export const POST = route(async (req) => {
  const file = (await req.formData()).get('file');
  if (!(file instanceof File)) throw new UserError('Δεν στάλθηκε αρχείο');
  if (file.size > 10 * 1024 * 1024) throw new UserError('Το logo ξεπερνά τα 10 MB');
  return saveLogo(Buffer.from(await file.arrayBuffer()));
});
export const DELETE = route(async () => removeLogo());
