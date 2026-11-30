import fs from 'node:fs/promises';
import path from 'node:path';
import { route } from '@/lib/http';
import type { MusicTrack } from '@/lib/schema';
import { MUSIC, musicFiles } from '@/lib/store';
import { mp3Duration } from '@/lib/voiceover';
export const dynamic = 'force-dynamic';

const g = globalThis as unknown as { __music?: Map<string, number> };
const cache = (g.__music ??= new Map());

export const GET = route(async () => {
  const out: MusicTrack[] = [];
  for (const file of await musicFiles()) {
    const full = path.join(MUSIC, file);
    const v = Math.round((await fs.stat(full)).mtimeMs), key = `${file}:${v}`;
    // Ένα χαλασμένο mp3 δεν πρέπει να κρύβει τα υπόλοιπα.
    const d = cache.get(key) ?? (await mp3Duration(await fs.readFile(full)).catch(() => 0));
    cache.set(key, d);
    if (d >= 1) out.push({ file, url: `/api/music/${encodeURIComponent(file)}?v=${v}`, durationInSeconds: d });
  }
  return out;
});
