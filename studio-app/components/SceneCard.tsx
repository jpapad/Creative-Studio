'use client';
import { useEffect, useRef, useState } from 'react';
import { audioIsStale, MOTIONS, OBJECT_POSITIONS, pad } from '@/lib/schema';
import { isStep } from '@/lib/steps';
import type { Asset, Motion, ObjectPosition, Preset, Scene } from '@/lib/schema';

const MOTION_LABEL: Record<Motion, string> = { 'zoom-in': 'Zoom in', 'zoom-out': 'Zoom out', 'pan-left': 'Pan αριστερά', 'pan-right': 'Pan δεξιά', 'pan-up': 'Pan πάνω', 'pan-down': 'Pan κάτω', drift: 'Drift', static: 'Σταθερή' };
const FOCUS_LABEL: Record<ObjectPosition, string> = { center: 'Κέντρο', left: 'Αριστερά', right: 'Δεξιά', top: 'Πάνω', bottom: 'Κάτω' };
export const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

/** Textarea λίστας: κρατά ό,τι πληκτρολογείς (κενές γραμμές, Enter) και στέλνει καθαρά items. */
export function ListField({ value, onChange, ...rest }: { value: string[]; onChange: (v: string[]) => void; id?: string; placeholder?: string; rows?: number }) {
  const [text, setText] = useState(value.join('\n'));
  useEffect(() => { setText((t) => (lines(t).join('\n') === value.join('\n') ? t : value.join('\n'))); }, [value]);
  return <textarea {...rest} className="field resize-y" value={text} onChange={(e) => { setText(e.target.value); onChange(lines(e.target.value)); }} />;
}

function Duration({ scene, locked, onChange }: { scene: Scene; locked: boolean; onChange: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <div>
      <label className="label" htmlFor={`d-${scene.id}`}>{locked ? 'Διάρκεια (ήχος + 0,4)' : 'Διάρκεια (δευτ.)'}</label>
      <input id={`d-${scene.id}`} className="field tabular-nums disabled:opacity-60" disabled={locked} inputMode="decimal" value={text ?? String(scene.durationInSeconds).replace('.', ',')}
        onChange={(e) => { setText(e.target.value); const n = Number(e.target.value.replace(',', '.')); if (n >= 0.5 && n <= 300) onChange(Math.round(n * 1000) / 1000); }} onBlur={() => setText(null)} />
    </div>
  );
}

export type SceneActions = {
  patch: (p: Partial<Scene>) => void;
  image: (f: File) => Promise<void>;
  audio: (f: File | null) => Promise<void>;
  clearAudio: () => Promise<void>;
  op: (op: 'add' | 'delete' | 'up' | 'down') => Promise<void>;
  prompt: () => Promise<void>;
  step: (on: boolean) => void;
  renumber: () => void;
  select: () => void;
  error: (m: string) => void;
};

export function SceneCard({ scene, index, count, asset, ingredients, active, elevenReady, working, preset, a }: { scene: Scene; index: number; count: number; asset?: Asset; ingredients: string[]; active: boolean; elevenReady: boolean; working: boolean; preset?: Preset; a: SceneActions }) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(false);
  const [writing, setWriting] = useState(false);
  const [before, setBefore] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const img = useRef<HTMLInputElement>(null), mp3 = useRef<HTMLInputElement>(null);
  const mustEnd = !!preset?.rules.requireEndCard && index === count - 1;
  const n = pad(index + 1), id = (k: string) => `${k}-${scene.id}`;
  const run = async (label: string, fn: () => Promise<void>) => { setBusy(label); try { await fn(); } catch (e) { a.error((e as Error).message); } finally { setBusy(''); } };
  const pick = (f?: File | null) => { if (f) void run('image', () => a.image(f)); };
  // Ξεχωριστά από το busy: όσο γράφει το Claude, ο ήχος και η εικόνα δουλεύουν κανονικά.
  const rewrite = async () => { const old = scene.midjourneyPrompt; setWriting(true); try { await a.prompt(); setBefore(old); } catch (e) { a.error((e as Error).message); } finally { setWriting(false); } };
  const copy = async () => { try { await navigator.clipboard.writeText(scene.midjourneyPrompt); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { a.error('Η αντιγραφή απέτυχε. Επίλεξε το κείμενο και πάτησε ⌘C.'); } };

  return (
    <section aria-label={`Σκηνή ${n}`} onFocusCapture={a.select} className={`border-t py-7 ${active ? 'border-olive' : 'border-line'}`}>
      <header className="mb-4 flex items-center gap-3">
        <button onClick={a.select} className={`font-serif text-3xl tabular-nums ${active ? 'text-olive' : ''}`} aria-label={`Δες τη σκηνή ${n} στο preview`}>{n}</button>
        <span className="min-w-0 flex-1 truncate text-mute">{scene.topBadge ? `${scene.topBadge}${isStep(scene) && scene.stageTag ? ` · ${scene.stageTag}` : ''}` : (scene.endCard ? 'Κάρτα τέλους' : index === 0 ? 'Τίτλος' : '')}</span>
        <button className="btn" aria-label="Μετακίνηση πάνω" disabled={!index} onClick={() => run('op', () => a.op('up'))}>↑</button>
        <button className="btn" aria-label="Μετακίνηση κάτω" disabled={index === count - 1} onClick={() => run('op', () => a.op('down'))}>↓</button>
        <button className="btn" onClick={() => run('op', () => a.op('add'))} title="Προσθήκη σκηνής κάτω από αυτή" aria-label={`Προσθήκη σκηνής μετά την ${n}`}>+</button>
        <button className={`btn ${confirm ? 'border-brick text-brick' : ''}`} disabled={count === 1} onBlur={() => setConfirm(false)} onClick={() => (confirm ? run('op', () => a.op('delete')) : setConfirm(true))}>{confirm ? 'Σίγουρα;' : 'Διαγραφή'}</button>
      </header>

      <div className="grid gap-5 md:grid-cols-[minmax(180px,2fr)_3fr]">
        <div className="space-y-3">
          <div role="button" tabIndex={0} aria-label={`Ανέβασμα εικόνας ${n}.png`} onClick={() => img.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), img.current?.click())}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOver(false); a.select(); pick(e.dataTransfer.files[0]); }}
            className={`relative aspect-video overflow-hidden rounded-sm border bg-field ${over ? 'border-olive' : asset?.image ? 'border-line' : 'border-dashed border-mute/60'}`}>
            {asset?.image && <img src={asset.image} alt={`Εικόνα σκηνής ${n}`} loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: scene.objectPosition }} />}
            {(!asset?.image || over || busy === 'image') && <div className="absolute inset-0 grid place-items-center bg-ink/80 p-4 text-center text-[13px] text-mute">{busy === 'image' ? 'Αποθήκευση…' : over ? `Άφησέ την για ${n}.png` : `Σύρε εδώ την εικόνα ή κλικ. Σώζεται ως ${n}.png`}</div>}
          </div>
          <input ref={img} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />

          <div>
            <div className="flex flex-wrap gap-2">
              <button className="btn" disabled={!!busy || working || !elevenReady || !scene.narration.trim()} title={elevenReady ? '' : 'Συμπλήρωσε το studio-app/.env.local'} onClick={() => run('tts', () => a.audio(null))}>{busy === 'tts' ? 'Παραγωγή…' : asset?.audio ? 'Regenerate Audio' : 'Generate Audio'}</button>
              <button className="btn" disabled={!!busy || working} onClick={() => mp3.current?.click()}>{busy === 'mp3' ? 'Ανέβασμα…' : 'Ανέβασε mp3'}</button>
              {scene.audio && <button className="btn" disabled={!!busy || working} onClick={() => run('clear', a.clearAudio)}>Ξεκλείδωμα</button>}
            </div>
            <input ref={mp3} type="file" accept=".mp3,audio/mpeg" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void run('mp3', () => a.audio(f)); e.target.value = ''; }} />
            {asset?.audio && <audio key={asset.audio} src={asset.audio} controls preload="metadata" aria-label={`Προακρόαση σκηνής ${n}`} className="mt-2 h-8 w-full" />}
            {audioIsStale(scene) && <p className="mt-2 text-[13px] text-brick">Η αφήγηση άλλαξε μετά την παραγωγή. Πάτησε Regenerate Audio.</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Duration scene={scene} locked={!!scene.audio} onChange={(v) => a.patch({ durationInSeconds: v })} />
            <div><label className="label" htmlFor={id('m')}>Κίνηση</label><select id={id('m')} className="field" value={scene.motion} onChange={(e) => a.patch({ motion: e.target.value as Motion })}>{MOTIONS.map((m) => <option key={m} value={m}>{MOTION_LABEL[m]}</option>)}</select></div>
            <div className="col-span-2"><label className="label" htmlFor={id('f')}>Εστίαση εικόνας</label><select id={id('f')} className="field" value={scene.objectPosition} onChange={(e) => a.patch({ objectPosition: e.target.value as ObjectPosition })}>{OBJECT_POSITIONS.map((o) => <option key={o} value={o}>{FOCUS_LABEL[o]}</option>)}</select></div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="mb-1 flex flex-wrap items-end gap-2"><label className="mr-auto text-xs text-mute" htmlFor={id('p')}>Midjourney prompt</label>{before !== null && !writing && <button className="btn" onClick={() => { a.patch({ midjourneyPrompt: before }); setBefore(null); }}>Αναίρεση</button>}<button className="btn" disabled={writing || !scene.narration.trim()} title={scene.narration.trim() ? 'Από την αφήγηση, τα υλικά και το preset' : 'Γράψε πρώτα αφήγηση'} onClick={rewrite}>{writing ? 'Γράφει…' : 'Regenerate Prompt'}</button><button className={`btn ${copied ? 'border-olive text-olive' : ''}`} onClick={copy}>{copied ? 'Αντιγράφηκε' : 'Copy'}</button></div>
            <textarea id={id('p')} rows={4} className="field resize-y text-[13px] read-only:opacity-60" readOnly={writing} value={scene.midjourneyPrompt} onChange={(e) => a.patch({ midjourneyPrompt: e.target.value })} />
          </div>
          <div><label className="label" htmlFor={id('n')}>Αφήγηση</label><textarea id={id('n')} rows={3} className="field resize-y" value={scene.narration} onChange={(e) => a.patch({ narration: e.target.value })} /></div>
          <div><label className="label" htmlFor={id('s')}>Υπότιτλοι</label><textarea id={id('s')} rows={2} className="field resize-y" placeholder={preset?.captions.mode === 'keyword' ? 'Κενό: ίδιοι με την αφήγηση. Τόνισε με *αστερίσκους*' : 'Κενό: ίδιοι με την αφήγηση'} value={scene.subtitle} onChange={(e) => a.patch({ subtitle: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor={id('b')}>Top badge</label><input id={id('b')} className="field" placeholder={`π.χ. ${preset?.badge.example ?? 'ΒΗΜΑ 01'}`} value={scene.topBadge ?? ''} onChange={(e) => a.patch({ topBadge: e.target.value || null })} onBlur={a.renumber} /></div>
          <div><label className="label" htmlFor={id('g')}>Stage tag</label><input id={id('g')} className="field disabled:opacity-60" maxLength={24} disabled={!isStep(scene)} title={isStep(scene) ? '' : 'Μόνο σε σκηνές που είναι βήματα'} placeholder="π.χ. Σοτάρισμα" value={scene.stageTag ?? ''} onChange={(e) => a.patch({ stageTag: e.target.value || null })} /></div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-olive" checked={isStep(scene)} disabled={!isStep(scene) && !!scene.topBadge} title={!isStep(scene) && scene.topBadge ? 'Σβήσε πρώτα το top badge' : ''} onChange={(e) => a.step(e.target.checked)} /> Βήμα εκτέλεσης</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-olive" checked={!!scene.listCard} onChange={(e) => a.patch({ listCard: e.target.checked ? { title: preset?.card.listTitle ?? 'Υλικά', items: [] } : null })} /> {preset?.card.listTitle ?? 'Λίστα υλικών'}</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-olive" checked={!!scene.endCard} disabled={mustEnd} onChange={(e) => a.patch({ endCard: e.target.checked ? { headline: 'Καλή όρεξη', subline: '', cta: '' } : null })} /> Κάρτα τέλους{mustEnd ? ' (υποχρεωτική)' : ''}</label>
          </div>
          {scene.listCard && <div className="space-y-2 border-l border-line pl-4">
            <input aria-label="Τίτλος λίστας" className="field" value={scene.listCard.title} onChange={(e) => a.patch({ listCard: { ...scene.listCard!, title: e.target.value } })} />
            <ListField rows={4} placeholder={ingredients.length ? `Κενό: τα υλικά του project\n${ingredients.join('\n')}` : 'Ένα ανά γραμμή'} value={scene.listCard.items} onChange={(items) => a.patch({ listCard: { ...scene.listCard!, items } })} />
          </div>}
          {scene.endCard && <div className="space-y-2 border-l border-line pl-4">
            {([['headline', 'Τίτλος'], ['subline', 'Υπότιτλος'], ['cta', 'Παρότρυνση']] as const).map(([k, l]) => <input key={k} aria-label={l} placeholder={l} className="field" value={scene.endCard![k]} onChange={(e) => a.patch({ endCard: { ...scene.endCard!, auto: undefined, [k]: e.target.value } })} />)}
          </div>}
        </div>
      </div>
    </section>
  );
}
