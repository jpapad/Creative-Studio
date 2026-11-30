import { z } from 'zod';
import { route } from '@/lib/http';
import { regeneratePrompt } from '@/lib/scene-prompt';
export const dynamic = 'force-dynamic';
const body = z.object({ id: z.string() });

export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => regeneratePrompt((await params).slug, body.parse(await req.json()).id, req.signal));
