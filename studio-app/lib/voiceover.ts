import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { parseBuffer } from 'music-metadata';
import { lockedDuration, type SceneAudio } from './schema.ts';
import { audioFile, loadPreset, readEnv, readProject, UserError, withLock, writeAsset, writeStoryboard } from './store.ts';

/** Το ffprobe αφαιρεί το encoder padding που μετρά το music-metadata (~50ms). Χωρίς ffprobe μένει το δεύτερο. */
async function probe(data: Uint8Array) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-mp3-'));
  try {
    const file = path.join(dir, 'a.mp3');
    await fs.writeFile(file, data);
    const { stdout } = await promisify(execFile)('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
    return Number(stdout) > 0 ? Number(stdout) : null;
  } catch { return null; } finally { await fs.rm(dir, { recursive: true, force: true }); }
}

export async function mp3Duration(data: Uint8Array) {
  const { format } = await parseBuffer(data, { mimeType: 'audio/mpeg' }, { duration: true }).catch(() => ({ format: {} as any }));
  if (!format.duration || !/MPEG/i.test(format.container ?? '') || !/Layer 3/i.test(format.codec ?? '')) throw new UserError('Το αρχείο δεν είναι έγκυρο .mp3');
  const exact = (await probe(data)) ?? format.duration;
  return Math.round(exact * 1000) / 1000;
}

type Alignment = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
export function wordsFromAlignment(a: Alignment | null | undefined) {
  const out: SceneAudio['words'] = [];
  let cur: SceneAudio['words'][number] | null = null;
  a?.characters.forEach((c, i) => {
    if (/^\s*$/.test(c)) { cur = null; return; }
    if (!cur) out.push((cur = { text: '', start: a.character_start_times_seconds[i], end: 0 }));
    cur.text += c;
    cur.end = a.character_end_times_seconds[i];
  });
  return out;
}

export async function elevenReady() {
  const env = await readEnv();
  return { key: !!env.ELEVENLABS_API_KEY?.trim(), voice: !!env.ELEVENLABS_VOICE_ID?.trim() };
}

/** Γράφει το mp3 και κλειδώνει τη διάρκεια της σκηνής στη διάρκειά του συν την ανάσα. */
async function commit(slug: string, sceneId: string, data: Uint8Array, make: (d: number) => Omit<SceneAudio, 'file' | 'durationInSeconds'>) {
  const duration = await mp3Duration(data);
  return withLock(slug, async () => {
    const { storyboard } = await readProject(slug);
    const i = storyboard.scenes.findIndex((s) => s.id === sceneId);
    if (i < 0) throw new UserError('Η σκηνή δεν υπάρχει πια', 404);
    if (duration < 0.5 || duration > 300) throw new UserError('Το ηχητικό πρέπει να διαρκεί από 0,5 έως 300 δευτερόλεπτα');
    await writeAsset(slug, 'audio', audioFile(i), data);
    const audio: SceneAudio = { file: audioFile(i), durationInSeconds: duration, ...make(duration) };
    storyboard.scenes[i].audio = audio;
    storyboard.scenes[i].durationInSeconds = lockedDuration(audio);
    await writeStoryboard(slug, storyboard);
  });
}

export async function uploadVoiceover(slug: string, sceneId: string, data: Uint8Array) {
  const { storyboard } = await readProject(slug);
  const narration = storyboard.scenes.find((s) => s.id === sceneId)?.narration ?? '';
  await commit(slug, sceneId, data, () => ({ source: 'upload', narration, words: [] }));
}

export async function generateVoiceover(slug: string, sceneId: string) {
  const env = await readEnv();
  const key = env.ELEVENLABS_API_KEY?.trim(), voice = env.ELEVENLABS_VOICE_ID?.trim();
  if (!key) throw new UserError('Λείπει το ELEVENLABS_API_KEY στο studio-app/.env.local');
  if (!voice) throw new UserError('Λείπει το ELEVENLABS_VOICE_ID στο studio-app/.env.local');
  const { storyboard } = await readProject(slug);
  const i = storyboard.scenes.findIndex((s) => s.id === sceneId);
  if (i < 0) throw new UserError('Άγνωστη σκηνή', 404);
  const narration = storyboard.scenes[i].narration.trim();
  if (!narration) throw new UserError('Η σκηνή δεν έχει αφήγηση');
  const preset = await loadPreset(storyboard.preset);
  const model = env.ELEVENLABS_MODEL_ID?.trim() || 'eleven_multilingual_v2';
  // Τα γειτονικά κείμενα κρατούν συνεχή τον τόνο ανάμεσα στις σκηνές (δεν υποστηρίζονται στο v3).
  const context = model.includes('v3') ? {} : { previous_text: storyboard.scenes[i - 1]?.narration || undefined, next_text: storyboard.scenes[i + 1]?.narration || undefined };
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text: narration, model_id: model, voice_settings: preset.voice, ...context }),
    signal: AbortSignal.timeout(120_000),
  }).catch((e) => { throw new UserError(`Αδυναμία σύνδεσης με ElevenLabs: ${e.message}`, 502); });
  if (!res.ok) {
    const body = await res.text();
    let detail = body.slice(0, 300);
    try { const d = JSON.parse(body).detail; detail = typeof d === 'string' ? d : d?.message ?? detail; } catch {}
    throw new UserError(`ElevenLabs ${res.status}: ${detail}`, 502);
  }
  const json = (await res.json()) as { audio_base64: string; alignment: Alignment | null };
  await commit(slug, sceneId, Buffer.from(json.audio_base64, 'base64'), () => ({ source: 'elevenlabs', narration, words: wordsFromAlignment(json.alignment) }));
}
