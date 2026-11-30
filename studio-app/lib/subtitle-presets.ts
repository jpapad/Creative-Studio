import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { subtitlePresetSchema, type SubtitlePreset } from './schema.ts';
import { atomicWrite, ROOT, UserError, withLock } from './store.ts';

const FILE = path.join(ROOT, 'skill', 'subtitle-presets.json');
const fileSchema = z.object({ presets: z.array(subtitlePresetSchema) });

export async function loadSubtitlePresets(): Promise<SubtitlePreset[]> {
  const text = await fs.readFile(FILE, 'utf8').catch((e: NodeJS.ErrnoException) => { if (e.code === 'ENOENT') return '{"presets":[]}'; throw e; });
  let raw: unknown;
  // Χαλασμένο αρχείο: σφάλμα, ποτέ άδεια λίστα, αλλιώς η επόμενη αποθήκευση θα έσβηνε τα presets.
  try { raw = JSON.parse(text); } catch { throw new UserError('Το skill/subtitle-presets.json δεν είναι έγκυρο JSON'); }
  const r = fileSchema.safeParse(raw);
  if (!r.success) throw new UserError('skill/subtitle-presets.json: ' + r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' · '));
  if (new Set(r.data.presets.map((p) => p.id)).size !== r.data.presets.length) throw new UserError('Διπλό id στο skill/subtitle-presets.json');
  return r.data.presets;
}
const write = (presets: SubtitlePreset[]) => atomicWrite(FILE, JSON.stringify({ presets }, null, 2) + '\n');

const input = subtitlePresetSchema.omit({ id: true, builtin: true });
export const saveSubtitlePreset = (body: unknown) => withLock('__subtitles', async () => {
  const p = input.parse(body), presets = await loadSubtitlePresets();
  const key = (s: string) => s.trim().toLocaleLowerCase('el');
  if (presets.some((x) => key(x.name) === key(p.name))) throw new UserError(`Υπάρχει ήδη preset «${p.name}». Διάλεξε άλλο όνομα.`, 409);
  if (presets.length >= 100) throw new UserError('Έως 100 subtitle presets');
  const id = `custom-${randomUUID().slice(0, 8)}`;
  const next = [...presets, { ...p, id, builtin: false }];
  await write(next);
  return { presets: next, id };
});

export const deleteSubtitlePreset = (id: string) => withLock('__subtitles', async () => {
  const presets = await loadSubtitlePresets(), p = presets.find((x) => x.id === id);
  if (!p) throw new UserError('Το preset δεν υπάρχει', 404);
  if (p.builtin) throw new UserError('Τα έτοιμα presets δεν διαγράφονται');
  const next = presets.filter((x) => x.id !== id);
  await write(next);
  return { presets: next };
});
