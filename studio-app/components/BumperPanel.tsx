'use client';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import type { BrandProps } from '@/lib/brand';
import { BUMPER_CATEGORIES, INTRO_CATALOG, introMeta, OUTRO_CATALOG, outroMeta, type BumperCategory, type IntroTemplate, type OutroTemplate } from '@/lib/bumper-catalog';
import { BUMPER_SECONDS, OUTRO_DEFAULTS, outroHeadline, resolveIntro, resolveOutro, safeUrl, type IntroConfig, type OutroConfig } from '@/lib/bumpers';
import { qrPath } from '@/lib/qr';
import type { Asset, Aspect, Preset, Storyboard } from '@/lib/schema';
import { subtitleStyle } from '@/lib/subtitle';
import type { Theme } from '@/remotion/theme';
import type { ThumbProps } from './BumperThumb';

const BumperThumb = dynamic(() => import('./BumperThumb'), { ssr: false, loading: () => <div className="aspect-video bg-field" /> });
export type Sfx = { file: string; url: string };

function Text({ id, label, value, max, placeholder, onChange }: { id: string; label: string; value: string; max: number; placeholder?: string; onChange: (v: string) => void }) {
  return <div><label className="label" htmlFor={id}>{label}</label><input id={id} className="field" autoComplete="off" maxLength={max} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></div>;
}
function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center gap-2 text-[13px]"><input id={id} type="checkbox" className="accent-olive" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
}
const seconds = (n: number) => `${n.toFixed(1).replace('.', ',')}s`;
function Timing({ id, value, recommended, sfx, list, onChange }: { id: string; value: number; recommended: number; sfx: string; list: Sfx[]; onChange: (p: { durationSeconds?: number; sfx?: string }) => void }) {
  const play = () => { const f = list.find((s) => s.file === sfx); if (f) void new Audio(f.url).play().catch(() => {}); };
  return (
    <div className="grid grid-cols-2 gap-3">
      <div><label className="label" htmlFor={`${id}-d`}>Διάρκεια {seconds(value)}</label><input id={`${id}-d`} type="range" min={BUMPER_SECONDS.min} max={BUMPER_SECONDS.max} step={0.1} className="mt-2 w-full accent-olive" value={value} onChange={(e) => onChange({ durationSeconds: Number(e.target.value) })} />{value !== recommended && <button type="button" className="text-xs text-mute underline hover:text-bone" onClick={() => onChange({ durationSeconds: recommended })}>Προτείνεται {seconds(recommended)}</button>}</div>
      <div><label className="label" htmlFor={`${id}-s`}>Ήχος εισόδου</label><div className="flex gap-1"><select id={`${id}-s`} className="field min-w-0" value={sfx} onChange={(e) => onChange({ sfx: e.target.value })}><option value="">Κανένας</option>{list.map((s) => <option key={s.file} value={s.file}>{s.file.replace(/\.mp3$/i, '')}</option>)}{sfx && !list.some((s) => s.file === sfx) && <option value={sfx}>{sfx} (λείπει)</option>}</select><button type="button" className="btn" aria-label="Άκουσε τον ήχο" disabled={!list.some((s) => s.file === sfx)} onClick={play}>▶</button></div></div>
    </div>
  );
}

type Props = { sb: Storyboard; preset: Preset; brand: BrandProps; assets: Asset[]; sfx: Sfx[]; view: Aspect; onChange: (p: Pick<Storyboard, 'introConfig' | 'outroConfig'>) => void; onSave: (intro: IntroConfig, outro: OutroConfig) => Promise<void>; onPreview: (at: 'intro' | 'outro') => void };
export function BumperPanel({ sb, preset, brand, assets, sfx, view, onChange, onSave, onPreview }: Props) {
  const intro = resolveIntro(sb, brand.brand), outro = resolveOutro(sb, brand.brand);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const setIntro = (p: Partial<IntroConfig>) => { setMessage(null); onChange({ introConfig: { ...sb.introConfig, ...p } }); };
  const setOutro = (p: Partial<OutroConfig>) => { setMessage(null); onChange({ outroConfig: { ...sb.outroConfig, ...p } }); };
  const save = async () => { setBusy(true); setMessage(null); try { await onSave(intro, outro); setMessage({ text: 'Αποθηκεύτηκε. Ισχύει για όσα projects δεν έχουν δικές τους ρυθμίσεις.' }); } catch (e) { setMessage({ text: (e as Error).message, bad: true }); } finally { setBusy(false); } };
  const [category, setCategory] = useState<BumperCategory | 'all'>('all');
  const im = introMeta(intro.template), om = outroMeta(outro.template), shows = (f: (typeof om.fields)[number]) => om.fields.includes(f);
  // Η διάρκεια ακολουθεί το template μόνο όσο δεν την έχει πειράξει ο χρήστης.
  const pickIntro = (t: IntroTemplate) => setIntro({ template: t, enabled: true, ...(intro.durationSeconds === im.recommendedDuration ? { durationSeconds: introMeta(t).recommendedDuration } : {}) });
  const pickOutro = (t: OutroTemplate) => setOutro({ template: t, enabled: true, ...(outro.durationSeconds === om.recommendedDuration ? { durationSeconds: outroMeta(t).recommendedDuration } : {}) });
  const { recipeUrl, ...ownOutro } = sb.outroConfig ?? {};
  const overridden = Object.keys(sb.introConfig ?? {}).length > 0 || Object.keys(ownOutro).length > 0;
  const reset = () => { setMessage(null); onChange({ introConfig: undefined, outroConfig: recipeUrl ? { recipeUrl } : undefined }); };
  const portrait = view === '9:16', grid = portrait ? 'grid grid-cols-4 gap-2' : 'grid grid-cols-2 gap-2';
  const link = safeUrl(outro.recipeUrl), badUrl = !!outro.recipeUrl.trim() && !link, hasQr = shows('qr');
  const tooLong = useMemo(() => !!link && !qrPath(link), [link]);

  // Τα thumbnails ξαναχτίζονται μόνο όταν αλλάξει κάτι που δείχνουν.
  const first = assets.findIndex((a) => a.image), last = assets.findLastIndex((a) => a.image);
  const key = JSON.stringify([intro, outro, sb.title, sb.meta, sb.ingredients, sb.scenes[0]?.topBadge, sb.scenes.find((s) => s.listCard)?.listCard?.title, sb.accentColor, preset.id, view, brand, assets[first]?.image, assets[last]?.image, sb.scenes[first]?.objectPosition, sb.scenes[last]?.objectPosition]);
  const thumbs = useMemo(() => {
    const theme: Theme = { preset, accent: sb.accentColor, portrait, subtitle: subtitleStyle(sb, preset) };
    const at = (i: number) => ({ image: assets[i]?.image ?? null, focus: sb.scenes[i]?.objectPosition });
    return {
      intro: Object.fromEntries(INTRO_CATALOG.map(({ id }): [string, ThumbProps] => [id, { kind: 'intro', props: { cfg: { ...intro, template: id }, title: sb.title, meta: sb.meta, ingredients: sb.ingredients, place: sb.scenes[0]?.topBadge ?? null, theme, brand, ...at(first) } }])),
      outro: Object.fromEntries(OUTRO_CATALOG.map(({ id }): [string, ThumbProps] => [id, { kind: 'outro', props: { cfg: { ...outro, template: id }, title: sb.title, meta: sb.meta, ingredients: sb.ingredients, listTitle: sb.scenes.find((s) => s.listCard)?.listCard?.title, theme, brand, ...at(last) } }])),
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const gallery = <T extends string>(kind: 'intro' | 'outro', list: readonly { id: T; name: string; description: string; category: BumperCategory; recommendedDuration: number }[], current: T, pick: (t: T) => void) => {
    const seen = category === 'all' ? list : list.filter((t) => t.category === category), now = list.find((t) => t.id === current)!;
    return (
      <>
        <div role="group" aria-label={`Template ${kind}`} className={grid}>{seen.map((t) => (
          <button key={t.id} type="button" aria-pressed={current === t.id} title={t.description} onClick={() => pick(t.id)} className={`flex flex-col overflow-hidden rounded-sm border text-left ${current === t.id ? 'border-olive' : 'border-line hover:border-mute'}`}>
            <span className="pointer-events-none block w-full" aria-hidden><BumperThumb item={thumbs[kind][t.id]} /></span>
            <span className={`px-2 pt-1 text-xs ${current === t.id ? 'text-olive' : 'text-bone'}`}>{t.name}</span>
            <span className="px-2 pb-1.5 text-[11px] leading-snug text-mute">{portrait ? '' : `${t.description} `}{seconds(t.recommendedDuration)}</span>
          </button>
        ))}</div>
        {!seen.some((t) => t.id === current) && <p className="text-xs text-mute">Επιλεγμένο: {now.name}, σε άλλη κατηγορία.</p>}
      </>
    );
  };
  const head = (id: string, label: string, on: boolean, toggle: (v: boolean) => void) => (
    <div className="flex items-center gap-3"><h3 className="mr-auto font-semibold">{label}</h3><button type="button" className="btn" disabled={!on} onClick={() => onPreview(id as 'intro' | 'outro')}>Preview {label}</button><button id={`${id}-on`} type="button" role="switch" aria-checked={on} aria-label={`${label} ενεργό`} onClick={() => toggle(!on)} className={`relative h-6 w-11 flex-none rounded-full border ${on ? 'border-olive bg-olive' : 'border-line bg-field'}`}><span className={`absolute top-0.5 h-4.5 w-4.5 rounded-full ${on ? 'left-5.5 bg-ink' : 'left-0.5 bg-mute'}`} /></button></div>
  );

  return (
    <section aria-label="Intro και Outro" className="space-y-4">
      {!brand.logoUrl && <p className="text-xs text-mute">Δεν έχεις ανεβάσει logo. Ανέβασέ το από το Brand Settings για να φαίνεται εδώ.</p>}
      <div role="group" aria-label="Κατηγορία template" className="flex flex-wrap gap-1.5">{[{ id: 'all' as const, name: 'Όλα' }, ...BUMPER_CATEGORIES].map((c) => <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`rounded-full border px-3 py-1 text-xs ${category === c.id ? 'border-olive bg-olive text-ink' : 'border-line text-mute hover:text-bone'}`}>{c.name}</button>)}</div>
      {head('intro', 'Intro', intro.enabled, (enabled) => setIntro({ enabled }))}
      {gallery('intro', INTRO_CATALOG, intro.template, pickIntro)}
      {intro.enabled && <div className="space-y-3">
        {im.overlay && <p className="text-xs text-mute">Εμφανίζεται πάνω στην 1η σκηνή, χωρίς να μεγαλώνει το βίντεο.</p>}
        <Timing id="intro" value={intro.durationSeconds} recommended={im.recommendedDuration} sfx={intro.sfx} list={sfx} onChange={setIntro} />
        <Text id="intro-title" label="Τίτλος" max={160} placeholder={sb.title} value={intro.title} onChange={(title) => setIntro({ title })} />
        <Text id="intro-sub" label={im.subtitle?.label ?? 'Υπότιτλος'} placeholder={im.subtitle?.placeholder} max={160} value={intro.subtitle} onChange={(subtitle) => setIntro({ subtitle })} />
        {im.subtitle && <p className="text-xs text-mute">{im.subtitle.help}</p>}
        {im.badges !== false && <Check id="intro-meta" label={sb.meta ? `Badges: ${sb.meta}` : 'Badges χρόνου και μερίδων (λείπουν τα στοιχεία κάτω από τον τίτλο)'} checked={intro.showMetaBadges} onChange={(showMetaBadges) => setIntro({ showMetaBadges })} />}
      </div>}

      <div className="border-t border-line pt-4">{head('outro', 'Outro', outro.enabled, (enabled) => setOutro({ enabled }))}</div>
      {gallery('outro', OUTRO_CATALOG, outro.template, pickOutro)}
      {outro.enabled && <div className="space-y-3">
        {sb.scenes.at(-1)?.endCard && <p className="text-xs text-brick">Η τελευταία σκηνή έχει και κάρτα τέλους. Θα φανούν δύο κλεισίματα.</p>}
        <Timing id="outro" value={outro.durationSeconds} recommended={om.recommendedDuration} sfx={outro.sfx} list={sfx} onChange={setOutro} />
        {shows('headline') && <><Text id="outro-head" label="Κείμενο" max={160} value={outro.headline} onChange={(headline) => setOutro({ headline })} />
        {om.headline && outro.headline.trim() === OUTRO_DEFAULTS.headline && <p className="text-xs text-mute">Όσο δεν το αλλάζεις, εδώ γράφει «{outroHeadline(outro)}».</p>}</>}
        <Text id="outro-url" label="Διεύθυνση που εμφανίζεται" max={120} placeholder={link ? new URL(link).hostname.replace(/^www\./, '') : 'example.gr'} value={outro.urlText} onChange={(urlText) => setOutro({ urlText })} />
        {shows('handle') && <Text id="outro-handle" label="Social handle" max={60} placeholder="@to_onoma_sou" value={outro.socialHandle} onChange={(socialHandle) => setOutro({ socialHandle })} />}
        <Text id="outro-recipe" label={hasQr ? 'Σελίδα συνταγής (QR code)' : 'Σελίδα συνταγής'} max={2048} placeholder="https://…" value={outro.recipeUrl} onChange={(v) => setOutro({ recipeUrl: v })} />
        {hasQr && badUrl && <p role="alert" className="text-xs text-brick">Το URL δεν είναι έγκυρο, οπότε δεν θα εμφανιστεί QR code.</p>}
        {hasQr && tooLong && <p role="alert" className="text-xs text-brick">Το URL είναι πολύ μεγάλο για QR που σκανάρεται από βίντεο. Βάλε πιο σύντομο.</p>}
        {hasQr && <Check id="outro-qr" label="QR code" checked={outro.showQrCode} onChange={(showQrCode) => setOutro({ showQrCode })} />}
        {outro.showQrCode && hasQr && !outro.recipeUrl.trim() && <p className="text-xs text-mute">Βάλε τη σελίδα της συνταγής για να εμφανιστεί QR code.</p>}
      </div>}

      <div className="space-y-2 border-t border-line pt-4">
        <button type="button" className="btn w-full py-2" disabled={busy} onClick={save}>{busy ? 'Αποθήκευση…' : 'Αποθήκευση ως Default στο Brand Kit'}</button>
        {overridden && <button type="button" className="btn w-full py-2" onClick={reset}>Επαναφορά στο Brand Kit</button>}
        {message && <p role={message.bad ? 'alert' : 'status'} className={`text-[13px] ${message.bad ? 'text-brick' : 'text-olive'}`}>{message.text}</p>}
        <p className="text-xs text-mute">Τίτλος, υπότιτλος και σελίδα συνταγής μένουν μόνο σε αυτό το project.</p>
      </div>
    </section>
  );
}
