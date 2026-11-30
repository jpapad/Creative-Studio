import { lockedDuration } from '@/lib/schema';
import { route } from '@/lib/http';
import { parseStoryboard, readProject, UserError, withLock, writeStoryboard } from '@/lib/store';
export const dynamic = 'force-dynamic';
type C = { params: Promise<{ slug: string }> };

export const GET = route<C>(async (_, { params }) => readProject((await params).slug));
export const PUT = route<C>(async (req, { params }) => {
  const { slug } = await params;
  const { rev, storyboard, force } = await req.json();
  return withLock(slug, async () => {
    const disk = await readProject(slug);
    if (!force && disk.rev !== rev) throw new UserError('Το storyboard.json άλλαξε στον δίσκο', 409);
    const next = parseStoryboard(storyboard);
    // Ήχος και κλειδωμένη διάρκεια αλλάζουν μόνο από το /api/audio.
    for (const s of next.scenes) {
      s.audio = disk.storyboard.scenes.find((x) => x.id === s.id)?.audio ?? null;
      if (s.audio) s.durationInSeconds = lockedDuration(s.audio);
    }
    // Η σειρά αλλάζει μόνο από το /scenes, γιατί τα NN.png ακολουθούν τη θέση.
    if (next.scenes.map((s) => s.id).join() !== disk.storyboard.scenes.map((s) => s.id).join()) throw new UserError('Η σειρά σκηνών άλλαξε στον δίσκο', 409);
    await writeStoryboard(slug, next);
    return readProject(slug);
  });
});
