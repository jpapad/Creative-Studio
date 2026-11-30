'use client';
import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import type { Asset, Aspect, Preset, Storyboard } from '@/lib/schema';
import { CLASSIC, STEP_PRESETS, stepDefaults, stepStyle, type StepStyle } from '@/lib/step-presets';
import { isStep, renumberSteps } from '@/lib/steps';
import { subtitleStyle } from '@/lib/subtitle';
import type { Theme } from '@/remotion/theme';

const StepThumb = dynamic(() => import('./StepThumb'), { ssr: false, loading: () => <div className="aspect-[760/290] bg-field" /> });
const CARDS = [{ id: CLASSIC, name: 'Του video preset', description: 'Το αρχικό badge του preset.' }, ...STEP_PRESETS];

type Props = { sb: Storyboard; preset: Preset; assets: Asset[]; view: Aspect; onChange: (fn: (s: Storyboard) => Storyboard) => void; onShow: (index: number) => void };
export function StepPanel({ sb, preset, assets, view, onChange, onShow }: Props) {
  const st = stepStyle(sb), def = stepDefaults(preset.id);
  const set = (p: Partial<StepStyle>) => onChange((s) => { const next = { ...s, stepStyle: { ...stepStyle(s), ...p } }; return p.autoRenumber ? renumberSteps(next) : next; });
  const first = sb.scenes.findIndex(isStep), steps = sb.scenes.filter(isStep).length, tagged = sb.scenes.filter((s) => isStep(s) && s.stageTag?.trim()).length;
  const image = assets[first]?.image ?? assets.find((a) => a.image)?.image ?? null, portrait = view === '9:16';
  const key = JSON.stringify([st, preset.id, sb.accentColor, portrait, image, sb.scenes.map((s) => [s.topBadge, s.stageTag]), sb.scenes[first]?.objectPosition]);
  const thumbs = useMemo(() => {
    const theme: Theme = { preset, accent: sb.accentColor, portrait, subtitle: subtitleStyle(sb, preset) };
    // Χωρίς βήματα στο project, δείγμα για να φαίνεται το στυλ.
    const real = first >= 0, scenes = real ? sb.scenes : [0, 1, 2].map((i) => ({ ...sb.scenes[0], topBadge: `ΒΗΜΑ 0${i + 1}`, stageTag: 'Προετοιμασία' }));
    // Στις κάρτες φαίνεται πάντα κάτι, ακόμη και με κλειστή ένδειξη.
    const shown = st.showStepLabel || (st.showStageTag && tagged > 0) || !real ? st : { ...st, showStepLabel: true };
    return Object.fromEntries(CARDS.map(({ id }) => [id, { sb: { scenes, stepStyle: { ...shown, presetId: id } }, index: real ? first : 0, theme, image, focus: sb.scenes[Math.max(0, first)]?.objectPosition }]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const check = (id: string, label: string, k: 'showStepLabel' | 'showStageTag' | 'autoRenumber', help?: string) => (
    <div><label className="flex items-center gap-2 text-[13px]"><input id={id} type="checkbox" className="accent-olive" checked={st[k]} onChange={(e) => set({ [k]: e.target.checked })} /> {label}</label>{help && <p className="mt-0.5 pl-6 text-xs text-mute">{help}</p>}</div>
  );
  const pick = (presetId: string) => { set({ presetId }); if (first >= 0) onShow(first); };
  return (
    <section aria-label="Step Style" className="space-y-4">
      <p className="text-xs text-mute">{steps ? `${steps} ${steps === 1 ? 'βήμα' : 'βήματα'}${tagged ? `, ${tagged} με stage tag` : ''}.` : 'Καμία σκηνή δεν είναι βήμα. Τσέκαρε «Βήμα εκτέλεσης» στην κάρτα μιας σκηνής.'}</p>
      <div role="group" aria-label="Step presets" className="grid grid-cols-2 gap-2">{CARDS.map((c) => (
        <button key={c.id} type="button" aria-pressed={st.presetId === c.id} title={c.description} onClick={() => pick(c.id)} className={`flex flex-col overflow-hidden rounded-sm border text-left ${st.presetId === c.id ? 'border-olive' : 'border-line hover:border-mute'}`}>
          <span className="pointer-events-none block w-full" aria-hidden><StepThumb {...thumbs[c.id]} /></span>
          <span className={`px-2 pt-1 text-xs ${st.presetId === c.id ? 'text-olive' : 'text-bone'}`}>{c.name}{c.id === def.presetId && <span className="text-mute"> (προτείνεται)</span>}</span>
          <span className="px-2 pb-1.5 text-[11px] leading-snug text-mute">{c.description}</span>
        </button>
      ))}</div>
      <div className="space-y-2.5">
        {check('step-label', 'Ένδειξη βήματος', 'showStepLabel')}
        {check('step-tag', 'Stage tag', 'showStageTag', tagged < steps ? `${steps - tagged} ${steps - tagged === 1 ? 'βήμα δεν έχει' : 'βήματα δεν έχουν'} stage tag. Γράψ’ το στην κάρτα της σκηνής ή πάτησε Regenerate Prompt.` : undefined)}
        {check('step-auto', 'Αυτόματη αρίθμηση', 'autoRenumber', 'Τα νούμερα ακολουθούν τη σειρά όταν μετακινείς, προσθέτεις ή διαγράφεις σκηνές.')}
      </div>
    </section>
  );
}
