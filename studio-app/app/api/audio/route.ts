import { z } from 'zod';
import { route } from '@/lib/http';
import { readProject, UserError, withLock, writeStoryboard } from '@/lib/store';
import { generateVoiceover, uploadVoiceover } from '@/lib/voiceover';
const body = z.object({ slug: z.string(), sceneId: z.string() });

/** JSON {slug, sceneId} → ElevenLabs. multipart {slug, sceneId, file} → δικό σου mp3. */
export const POST = route(async (req) => {
  if (req.headers.get('content-type')?.startsWith('multipart/form-data')) {
    const form = await req.formData();
    const { slug, sceneId } = body.parse({ slug: form.get('slug'), sceneId: form.get('sceneId') });
    const file = form.get('file');
    if (!(file instanceof File)) throw new UserError('Δεν στάλθηκε αρχείο');
    if (file.size > 50 * 1024 * 1024) throw new UserError('Το mp3 ξεπερνά τα 50 MB');
    await uploadVoiceover(slug, sceneId, new Uint8Array(await file.arrayBuffer()));
    return readProject(slug);
  }
  const { slug, sceneId } = body.parse(await req.json());
  await generateVoiceover(slug, sceneId);
  return readProject(slug);
});

/** Ξεκλειδώνει τη διάρκεια. Το mp3 μένει στον φάκελο. */
export const DELETE = route(async (req) => {
  const { slug, sceneId } = body.parse(await req.json());
  return withLock(slug, async () => {
    const { storyboard } = await readProject(slug);
    const s = storyboard.scenes.find((x) => x.id === sceneId);
    if (!s) throw new UserError('Άγνωστη σκηνή', 404);
    s.audio = null;
    await writeStoryboard(slug, storyboard);
    return readProject(slug);
  });
});
