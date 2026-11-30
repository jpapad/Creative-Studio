import fs from 'node:fs/promises';
import path from 'node:path';
import { route } from '@/lib/http';
import { SFX, sfxFiles, UserError } from '@/lib/store';
import { stream } from '@/lib/stream';
export const dynamic = 'force-dynamic';

// Από API και όχι από το /public: έτσι φαίνονται αμέσως και όσα προσθέσεις μετά το build.
export const GET = route<{ params: Promise<{ file: string }> }>(async (req, { params }) => {
  const raw = (await params).file;
  const name = (await sfxFiles()).find((f) => f === raw || encodeURIComponent(f) === raw);
  if (!name) throw new UserError('Δεν βρέθηκε', 404);
  const file = path.join(SFX, name);
  return stream(req, file, (await fs.stat(file)).size);
});
