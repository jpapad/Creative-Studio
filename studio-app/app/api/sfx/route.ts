import fs from 'node:fs/promises';
import path from 'node:path';
import { route } from '@/lib/http';
import { SFX, sfxFiles } from '@/lib/store';
export const dynamic = 'force-dynamic';

export const GET = route(async () => Promise.all((await sfxFiles()).map(async (file) => ({ file, url: `/api/sfx/${encodeURIComponent(file)}?v=${Math.round((await fs.stat(path.join(SFX, file))).mtimeMs)}` }))));
