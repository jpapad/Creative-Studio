import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { parseEnv } from 'node:util';
import { PRESET_IDS, finalName, lockedDuration, pad, presetSchema, storyboardSchema } from './schema.ts';
import { subtitleStyle } from './subtitle.ts';
import { enforceRules } from './theme.ts';
import type { Asset, Preset, Project, ProjectSummary, Storyboard } from './schema.ts';

// Τόσο ο Next όσο και τα scripts τρέχουν με cwd = studio-app/
export const APP = process.cwd();
export const ROOT = path.resolve(/*turbopackIgnore: true*/ APP, '..');
export const VIDEOS = path.join(ROOT, 'videos');
const PRESETS = path.join(ROOT, 'skill', 'presets');

export class UserError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

export function projectDir(slug: string) {
  if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(slug)) throw new UserError('Μη έγκυρο slug (μόνο a-z, 0-9, -)');
  return path.join(VIDEOS, slug);
}
export const imageFile = (i: number) => `${pad(i + 1)}.png`;
export const audioFile = (i: number) => `${pad(i + 1)}.mp3`;

export async function loadPresets(): Promise<Preset[]> {
  return Promise.all(PRESET_IDS.map(async (id) => presetSchema.parse(JSON.parse(await fs.readFile(path.join(PRESETS, `${id}.json`), 'utf8')))));
}
export const MUSIC = path.join(APP, 'public', 'music');
export const musicFiles = async () => (await fs.readdir(MUSIC).catch(() => [] as string[])).filter((f) => /\.mp3$/i.test(f) && !f.startsWith('.')).sort((a, b) => a.localeCompare(b, 'el'));
export const SFX = path.join(APP, 'public', 'sfx');
export const sfxFiles = async () => (await fs.readdir(SFX).catch(() => [] as string[])).filter((f) => /\.mp3$/i.test(f) && !f.startsWith('.')).sort((a, b) => a.localeCompare(b, 'el'));
export const loadPreset = async (id: string) => (await loadPresets()).find((p) => p.id === id)!;

export async function readEnv() {
  // Από το αρχείο, όχι από το process.env: ισχύει αμέσως μόλις το σώσεις.
  return parseEnv(await fs.readFile(path.join(APP, '.env.local'), 'utf8').catch(() => ''));
}

export const PACK = 'publish-pack.md', THUMB = 'thumbnail.jpg';

const mtime = async (f: string) => fs.stat(f).then((s) => Math.round(s.mtimeMs), () => null);

/** Συμπληρώνει ids/κενά ώστε να γίνονται δεκτά και χειρόγραφα storyboards. */
export function parseStoryboard(raw: any): Storyboard {
  if (Array.isArray(raw?.scenes)) {
    raw.scenes.forEach((s: any, i: number) => {
      s.id ||= `s${i + 1}`;
      if (s.listCard === true) s.listCard = {};
      if (s.listCard === false) s.listCard = null;
      if (s.endCard === true) s.endCard = { headline: raw.title };
      if (s.endCard === false) s.endCard = null;
    });
    if (new Set(raw.scenes.map((s: any) => s.id)).size !== raw.scenes.length) throw new UserError('Διπλό scene id στο storyboard.json');
  }
  const r = storyboardSchema.safeParse(raw);
  if (!r.success) throw new UserError('Μη έγκυρο storyboard — ' + r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' · '));
  return r.data;
}

const hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 16);

export async function readProject(slug: string, mediaBase = '/api/media'): Promise<Project> {
  const dir = projectDir(slug);
  const text = await fs.readFile(path.join(dir, 'storyboard.json'), 'utf8').catch(() => { throw new UserError(`Δεν βρέθηκε το project «${slug}»`, 404); });
  let raw;
  try { raw = JSON.parse(text); } catch (e) { throw new UserError(`Το storyboard.json δεν είναι έγκυρο JSON: ${(e as Error).message}`); }
  const storyboard = parseStoryboard(raw);
  const url = async (rel: string) => { const t = await mtime(path.join(dir, rel)); return t ? `${mediaBase}/${slug}/${rel}?v=${t}` : null; };
  const assets: Asset[] = await Promise.all(storyboard.scenes.map(async (s, i) => ({
    image: await url(`images/${imageFile(i)}`),
    audio: s.audio ? await url(`audio/${s.audio.file}`) : null,
  })));
  storyboard.scenes.forEach((s, i) => { if (!assets[i].audio) s.audio = null; if (s.audio) s.durationInSeconds = lockedDuration(s.audio); });
  storyboard.subtitleStyle = subtitleStyle(storyboard, await loadPreset(storyboard.preset));
  return { slug, rev: hash(text), storyboard, assets, finals: { '16:9': await url(finalName('16:9')), '9:16': await url(finalName('9:16')) }, pack: { markdown: await url(PACK), thumbnail: await url(THUMB) } };
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const entries = await fs.readdir(VIDEOS, { withFileTypes: true }).catch(() => []);
  const out: ProjectSummary[] = [];
  for (const e of entries.filter((x) => x.isDirectory() && /^[a-z0-9][a-z0-9-]*$/.test(x.name))) {
    if (!(await mtime(path.join(VIDEOS, e.name, 'storyboard.json')))) continue;
    try {
      const p = await readProject(e.name);
      out.push({ slug: e.name, title: p.storyboard.title, preset: p.storyboard.preset, aspectRatio: p.storyboard.aspectRatio, scenes: p.storyboard.scenes.length, images: p.assets.filter((a) => a.image).length, hasVideo: Object.values(p.finals).some(Boolean) });
    } catch (err) {
      out.push({ slug: e.name, title: e.name, preset: '', aspectRatio: '', scenes: 0, images: 0, hasVideo: false, error: (err as Error).message });
    }
  }
  return out.sort((a, b) => a.title.localeCompare(b.title, 'el'));
}

export async function atomicWrite(file: string, data: string | Uint8Array) {
  const tmp = `${file}.${randomUUID().slice(0, 8)}.tmp`;
  await fs.writeFile(tmp, data);
  await fs.rename(tmp, file);
}

export function promptsMarkdown(s: Storyboard, preset: Preset) {
  const body = s.scenes.map((x, i) => `## ${pad(i + 1)}${x.topBadge ? ` · ${x.topBadge}` : ''}\n\n**Αρχείο:** \`images/${imageFile(i)}\`\n\n**Αφήγηση:** ${x.narration || '—'}\n\n\`\`\`text\n${x.midjourneyPrompt}\n\`\`\`\n`).join('\n');
  return `# ${s.title} — Midjourney prompts\n\nPreset: ${preset.label} · Format: ${s.aspectRatio} · Σκηνές: ${s.scenes.length}\n\n${body}`;
}

export async function writeStoryboard(slug: string, input: Storyboard) {
  const preset = await loadPreset(input.preset);
  const storyboard = enforceRules({ ...input, subtitleStyle: subtitleStyle(input, preset) }, preset);
  const dir = projectDir(slug);
  await fs.mkdir(path.join(dir, 'images'), { recursive: true });
  await fs.mkdir(path.join(dir, 'audio'), { recursive: true });
  await atomicWrite(path.join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 2) + '\n');
  await atomicWrite(path.join(dir, 'prompts.md'), promptsMarkdown(storyboard, preset));
}

export async function writeAsset(slug: string, kind: 'images' | 'audio', name: string, data: Uint8Array) {
  const dir = path.join(projectDir(slug), kind);
  await fs.mkdir(dir, { recursive: true });
  await atomicWrite(path.join(dir, name), data);
}

// Μία αλλαγή τη φορά ανά project, ακόμη και μετά από HMR.
const g = globalThis as unknown as { __locks?: Map<string, Promise<unknown>> };
const locks = (g.__locks ??= new Map());
export function withLock<T>(slug: string, fn: () => Promise<T>): Promise<T> {
  const run = (locks.get(slug) ?? Promise.resolve()).then(fn, fn) as Promise<T>;
  locks.set(slug, run.catch(() => {}));
  return run;
}

/** Νέα σειρά σκηνών: μετονομάζει images/audio ώστε το NN να ακολουθεί τη σκηνή. */
export async function reorderScenes(slug: string, before: Storyboard, after: Storyboard['scenes']) {
  const dir = projectDir(slug);
  const oldIndex = new Map(before.scenes.map((s, i) => [s.id, i]));
  const stamp = Date.now();
  for (const [kind, name] of [['images', imageFile], ['audio', audioFile]] as const) {
    const base = path.join(dir, kind);
    const has = async (f: string) => (await mtime(path.join(base, f))) !== null;
    const parked: [string, string | null][] = [];
    for (const [id, i] of oldIndex) {
      const to = after.findIndex((s) => s.id === id);
      // Παλιότερα projects έχουν voiceover-NN.mp3: παίρνουν το νέο όνομα στην πρώτη αλλαγή.
      const scene = before.scenes[i], cur = kind === 'audio' ? scene.audio?.file ?? name(i) : name(i);
      if ((to === i && cur === name(i)) || !(await has(cur))) continue;
      const tmp = `.move-${stamp}-${cur}`;
      await fs.rename(path.join(base, cur), path.join(base, tmp));
      parked.push([tmp, to < 0 ? null : name(to)]);
    }
    for (const [tmp, to] of parked) {
      if (to) await fs.rename(path.join(base, tmp), path.join(base, to));
      else {
        // Διαγραμμένη σκηνή: τα αρχεία της πάνε στο .trash, δεν χάνονται.
        await fs.mkdir(path.join(dir, '.trash'), { recursive: true });
        await fs.rename(path.join(base, tmp), path.join(dir, '.trash', tmp.replace('.move-', '')));
      }
    }
  }
  after.forEach((s, i) => { if (s.audio) s.audio.file = audioFile(i); });
  await writeStoryboard(slug, { ...before, scenes: after });
}
