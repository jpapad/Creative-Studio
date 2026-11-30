import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { route } from '@/lib/http';
import { stepStyle } from '@/lib/step-presets';
import { autoNumber, isStep } from '@/lib/steps';
import { restyle } from '@/lib/theme';
import { loadPresets, readProject, reorderScenes, UserError, withLock } from '@/lib/store';
const body = z.object({ op: z.enum(['add', 'delete', 'up', 'down']), id: z.string() });

export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => {
  const { slug } = await params;
  const { op, id } = body.parse(await req.json());
  return withLock(slug, async () => {
    const { storyboard: sb } = await readProject(slug);
    const i = sb.scenes.findIndex((s) => s.id === id);
    if (i < 0) throw new UserError('Άγνωστη σκηνή', 404);
    const next = [...sb.scenes];
    if (op === 'delete') {
      if (next.length === 1) throw new UserError('Χρειάζεται τουλάχιστον μία σκηνή');
      next.splice(i, 1);
    } else if (op === 'add') {
      if (next.length >= 99) throw new UserError('Έως 99 σκηνές');
      const all = await loadPresets();
      const preset = all.find((p) => p.id === sb.preset)!;
      next.splice(i + 1, 0, { id: randomUUID().slice(0, 8), narration: '', subtitle: '', midjourneyPrompt: restyle('', preset, sb.aspectRatio, all), durationInSeconds: 4, motion: preset.motion.sequence[(i + 1) % preset.motion.sequence.length], objectPosition: 'center', topBadge: stepStyle(sb).autoRenumber && isStep(next[i]) ? next[i].topBadge : null, stageTag: null, listCard: null, endCard: null, audio: null });
    } else {
      const j = op === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= next.length) throw new UserError('Δεν μετακινείται άλλο');
      [next[i], next[j]] = [next[j], next[i]];
    }
    await reorderScenes(slug, sb, autoNumber({ ...sb, scenes: next }).scenes);
    return readProject(slug);
  });
});
