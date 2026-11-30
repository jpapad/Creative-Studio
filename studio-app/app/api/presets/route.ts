import { route } from '@/lib/http';
import { loadPresets } from '@/lib/store';
import { elevenReady } from '@/lib/voiceover';
export const dynamic = 'force-dynamic';
export const GET = route(async () => ({ presets: await loadPresets(), eleven: await elevenReady() }));
