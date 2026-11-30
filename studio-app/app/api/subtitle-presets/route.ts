import { z } from 'zod';
import { route } from '@/lib/http';
import { deleteSubtitlePreset, loadSubtitlePresets, saveSubtitlePreset } from '@/lib/subtitle-presets';
export const dynamic = 'force-dynamic';

export const GET = route(async () => ({ presets: await loadSubtitlePresets() }));
export const POST = route(async (req) => saveSubtitlePreset(await req.json()));
export const DELETE = route(async (req) => deleteSubtitlePreset(z.object({ id: z.string() }).parse(await req.json()).id));
