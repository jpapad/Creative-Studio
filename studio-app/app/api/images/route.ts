import sharp from 'sharp';
import { route } from '@/lib/http';
import { imageFile, readProject, UserError, withLock, writeAsset } from '@/lib/store';

export const POST = route(async (req) => {
  const form = await req.formData();
  const slug = String(form.get('slug') ?? ''), id = String(form.get('sceneId') ?? ''), file = form.get('file');
  if (!(file instanceof File)) throw new UserError('Δεν στάλθηκε αρχείο');
  if (file.size > 50 * 1024 * 1024) throw new UserError('Η εικόνα ξεπερνά τα 50 MB');
  const png = await sharp(Buffer.from(await file.arrayBuffer())).rotate().resize({ width: 3840, height: 3840, fit: 'inside', withoutEnlargement: true }).png().toBuffer().catch(() => { throw new UserError('Το αρχείο δεν είναι εικόνα (PNG, JPG, WebP)'); });
  return withLock(slug, async () => {
    const { storyboard } = await readProject(slug);
    const i = storyboard.scenes.findIndex((s) => s.id === id);
    if (i < 0) throw new UserError('Άγνωστη σκηνή', 404);
    await writeAsset(slug, 'images', imageFile(i), png);
    return readProject(slug);
  });
});
