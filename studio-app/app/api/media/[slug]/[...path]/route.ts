import fs from 'node:fs/promises';
import path from 'node:path';
import { stream } from '@/lib/stream';
import { route } from '@/lib/http';
import { projectDir, UserError } from '@/lib/store';
export const dynamic = 'force-dynamic';

export const GET = route<{ params: Promise<{ slug: string; path: string[] }> }>(async (req, { params }) => {
  const { slug, path: parts } = await params;
  const rel = parts.join('/');
  if (!/^(images\/\d{2}\.png|audio\/(voiceover-)?\d{2}\.mp3|final(-16x9|-9x16)?\.mp4|publish-pack\.md|thumbnail\.jpg)$/.test(rel)) throw new UserError('Δεν βρέθηκε', 404);
  const file = path.join(projectDir(slug), rel);
  const stat = await fs.stat(file).catch(() => { throw new UserError('Δεν βρέθηκε', 404); });
  return stream(req, file, stat.size);
});
