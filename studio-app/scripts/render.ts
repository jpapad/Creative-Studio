// Χρήση: node scripts/render.ts <slug> [16:9|9:16|both]   (τρέχει και χωρίς τον Next server)
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, renderMedia, selectComposition, makeCancelSignal } from '@remotion/renderer';
import { LOGO, readBrand } from '../lib/brand-store.ts';
import { ASPECTS, finalName } from '../lib/schema.ts';
import type { Aspect } from '../lib/schema.ts';
import { APP, loadPreset, MUSIC, musicFiles, projectDir, SFX, sfxFiles, readProject, VIDEOS } from '../lib/store.ts';
import { timeline } from '../lib/timeline.ts';
import { mp3Duration } from '../lib/voiceover.ts';

const emit = (o: object) => console.log('@@' + JSON.stringify(o));
const slug = process.argv[2] ?? '';
const which = process.argv[3];
if (which && which !== 'both' && !ASPECTS.includes(which as Aspect)) { console.error('Format: 16:9, 9:16 ή both'); process.exit(2); }
const { cancel, cancelSignal } = makeCancelSignal();
let cancelled = false;
process.on('SIGTERM', () => { cancelled = true; cancel(); });

/**
 * Όταν το render ξεκινά από τον Next, το Chrome κάτω από ~/Desktop πέφτει με
 * «icudtl.dat not found in bundle» στις υποδιεργασίες του. Από ~/Library/Caches δουλεύει.
 */
async function browser() {
  const found = await ensureBrowser();
  if (!('path' in found) || process.platform !== 'darwin') return undefined;
  const src = path.dirname(found.path);
  const version = path.basename(path.dirname(path.dirname(src)));
  const dest = path.join(os.homedir(), 'Library/Caches/creative-studio', version);
  const exe = path.join(dest, path.basename(found.path));
  if (!fs.existsSync(exe)) {
    const tmpCopy = `${dest}.${process.pid}`;
    fs.cpSync(src, tmpCopy, { recursive: true, verbatimSymlinks: true });
    if (!fs.existsSync(dest)) fs.renameSync(tmpCopy, dest); else fs.rmSync(tmpCopy, { recursive: true, force: true });
  }
  return exe;
}

const songs = await musicFiles(), effects = await sfxFiles();
const types: Record<string, string> = { '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url!, 'http://x').pathname).slice(1);
  const logo = rel === 'brand/logo.png';
  const type = types[path.extname(rel).toLowerCase()];
  const song = rel.startsWith('music/') ? songs.find((f) => f === rel.slice(6)) : undefined;
  const effect = rel.startsWith('sfx/') ? effects.find((f) => f === rel.slice(4)) : undefined;
  if (!type || (!song && !effect && !logo && !/^[a-z0-9-]+\/(images|audio)\/[\w-]+\.(png|mp3)$/.test(rel))) return void res.writeHead(404).end();
  const file = logo ? LOGO : song ? path.join(MUSIC, song) : effect ? path.join(SFX, effect) : path.join(VIDEOS, rel);
  if (!fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': type, 'content-length': fs.statSync(file).size, 'access-control-allow-origin': '*' });
  fs.createReadStream(file).pipe(res);
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-bundle-'));
const dir = projectDir(slug);
const tmp = path.join(dir, `.render-${process.pid}.mp4`);
let code = 0;
try {
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  const { storyboard, assets } = await readProject(slug, base);
  const preset = await loadPreset(storyboard.preset);
  const brand = await readBrand(`${base}/brand/logo.png`);
  let music = null;
  if (storyboard.music) {
    const file = storyboard.music.file;
    if (!songs.includes(file)) throw new Error(`Λείπει η μουσική «${file}» από το public/music`);
    music = { url: `${base}/music/${encodeURIComponent(file)}`, durationInSeconds: await mp3Duration(fs.readFileSync(path.join(MUSIC, file))) };
  }
  const tl = timeline(storyboard, brand.brand);
  const sfx: Record<string, string> = {};
  for (const c of [tl.intro, tl.outro]) {
    if (!c.enabled || !c.sfx) continue;
    if (!effects.includes(c.sfx)) throw new Error(`Λείπει το ηχητικό εφέ «${c.sfx}» από το public/sfx`);
    sfx[c.sfx] = `${base}/sfx/${encodeURIComponent(c.sfx)}`;
  }
  const formats: Aspect[] = which === 'both' ? [...ASPECTS] : [(which as Aspect) ?? storyboard.aspectRatio];
  // Ο κόκκος του φιλμ δεν συμπιέζεται: χωρίς όριο, 44 δευτ. βγαίνουν ~170 MB.
  const quality = preset.texture.type === 'film' ? { crf: 22, encodingMaxRate: '8M', encodingBufferSize: '16M' } as const : { crf: 18 };
  emit({ stage: 'bundle', progress: 0 });
  const serveUrl = await bundle({ entryPoint: path.join(APP, 'remotion/index.ts'), outDir, rootDir: APP, onProgress: (p) => emit({ stage: 'bundle', progress: p / 100 }) });
  const browserExecutable = await browser();
  for (const [n, aspectRatio] of formats.entries()) {
    const label = formats.length > 1 ? `${aspectRatio} (${n + 1} από ${formats.length})` : aspectRatio;
    emit({ stage: 'render', progress: n / formats.length, label });
    const inputProps = { storyboard: { ...storyboard, aspectRatio }, assets, preset, music, brand, sfx };
    const composition = await selectComposition({ browserExecutable, serveUrl, id: 'Studio', inputProps });
    await renderMedia({ browserExecutable, serveUrl, composition, inputProps, codec: 'h264', ...quality, pixelFormat: 'yuv420p', colorSpace: 'bt709', enforceAudioTrack: true, outputLocation: tmp, cancelSignal, timeoutInMilliseconds: 60_000, onProgress: ({ progress }) => emit({ stage: 'render', progress: (n + progress) / formats.length, label }) });
    // Κάθε format γράφεται μόλις τελειώσει: αν αποτύχει το δεύτερο, το πρώτο μένει.
    const file = path.join(dir, finalName(aspectRatio));
    fs.renameSync(tmp, file);
    console.log(`✓ ${file}`);
  }
  emit({ stage: 'done', progress: 1 });
} catch (e) {
  code = 1;
  emit(cancelled ? { stage: 'cancelled' } : { stage: 'error', error: (e as Error).message });
} finally {
  fs.rmSync(tmp, { force: true });
  fs.rmSync(outDir, { recursive: true, force: true });
  process.exit(code);
}
