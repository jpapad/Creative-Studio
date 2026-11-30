// Χρήση: node scripts/studio.ts finalize|voiceover|validate <slug> [--force]
//        node scripts/studio.ts restyle <slug> [preset]   (χωρίς voiceover)
import fs from 'node:fs/promises';
import path from 'node:path';
import { audioIsStale, totalFrames, FPS, pad } from '../lib/schema.ts';
import { applyPreset, restyle } from '../lib/theme.ts';
import { loadPresets, parseStoryboard, projectDir, readProject, writeStoryboard } from '../lib/store.ts';
import { loadSubtitlePresets } from '../lib/subtitle-presets.ts';
import { applySubtitlePreset, suggestedSubtitle } from '../lib/subtitle.ts';
import { stepDefaults } from '../lib/step-presets.ts';
import { autoNumber } from '../lib/steps.ts';
import { elevenReady, generateVoiceover } from '../lib/voiceover.ts';

const [cmd, slug = ''] = process.argv.slice(2);
const force = process.argv.includes('--force');
if (!['finalize', 'voiceover', 'validate', 'restyle'].includes(cmd)) { console.error('Χρήση: studio.ts finalize|voiceover|validate|restyle <slug> [--force]'); process.exit(2); }

try {
  const dir = projectDir(slug);
  await readProject(slug);
  if (cmd === 'finalize') {
    const sb = parseStoryboard(JSON.parse(await fs.readFile(path.join(dir, 'storyboard.json'), 'utf8')));
    const all = await loadPresets(), preset = all.find((p) => p.id === sb.preset)!;
    for (const s of sb.scenes) if (s.midjourneyPrompt.trim()) s.midjourneyPrompt = restyle(s.midjourneyPrompt, preset, sb.aspectRatio, all);
    // Νέο project (δεν έχει ξαναπεράσει από εδώ): προτεινόμενο subtitle preset. Τα υπάρχοντα μένουν όπως είναι.
    const first = !(await fs.stat(path.join(dir, 'prompts.md')).catch(() => null)), isNew = first && !sb.subtitleStyle;
    if (first) sb.stepStyle = { ...stepDefaults(sb.preset), ...sb.stepStyle };
    const sub = isNew ? suggestedSubtitle(preset, await loadSubtitlePresets()) : undefined;
    if (sub) sb.subtitleStyle = applySubtitlePreset(sub, sb.accentColor);
    await writeStoryboard(slug, first ? autoNumber(sb) : sb);
    console.log('✓ storyboard.json, prompts.md, images/, audio/');
  }
  if (cmd === 'restyle') {
    const all = await loadPresets(), { storyboard } = await readProject(slug);
    const id = process.argv[4] ?? storyboard.preset, next = all.find((p) => p.id === id);
    if (!next) throw new Error(`Άγνωστο preset «${id}»`);
    await writeStoryboard(slug, applyPreset(storyboard, next, all, await loadSubtitlePresets()));
    console.log(`✓ ${next.label}: prompts, accent, κίνηση`);
  }
  let failed = 0;
  if (cmd === 'finalize' || cmd === 'voiceover') {
    const { key, voice } = await elevenReady();
    if (!key || !voice) {
      console.log(`– Χωρίς voiceover: λείπει ${[!key && 'ELEVENLABS_API_KEY', !voice && 'ELEVENLABS_VOICE_ID'].filter(Boolean).join(' και ')} στο studio-app/.env.local. Οι διάρκειες είναι εκτιμήσεις.`);
      if (cmd === 'voiceover') process.exitCode = 1;
    } else {
      const { storyboard } = await readProject(slug);
      for (const [i, s] of storyboard.scenes.entries()) {
        if (!s.narration.trim()) { console.log(`– ${pad(i + 1)} χωρίς αφήγηση`); continue; }
        if (s.audio && !force && !audioIsStale(s)) { console.log(`– ${pad(i + 1)} υπάρχει ήδη`); continue; }
        if (s.audio?.source === 'upload') { console.log(`– ${pad(i + 1)} δικό σου mp3, δεν αλλάζει`); continue; }
        try {
          await generateVoiceover(slug, s.id);
          console.log(`✓ ${pad(i + 1)} ${(await readProject(slug)).storyboard.scenes[i].durationInSeconds}s κλειδωμένο`);
        } catch (e) { failed++; console.error(`✗ ${pad(i + 1)} ${(e as Error).message}`); }
      }
    }
  }
  const p = await readProject(slug);
  console.log(`${slug}: ${p.storyboard.scenes.length} σκηνές · ${(totalFrames(p.storyboard) / FPS).toFixed(1)}s · εικόνες ${p.assets.filter((a) => a.image).length}/${p.assets.length} · ήχος ${p.assets.filter((a) => a.audio).length}/${p.assets.length}`);
  console.log(`WebUI: http://localhost:3000/?project=${slug}`);
  if (failed) process.exitCode = 1;
} catch (e) { console.error('✗ ' + (e as Error).message); process.exit(1); }
