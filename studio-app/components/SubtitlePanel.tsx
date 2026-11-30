'use client';
import { useState } from 'react';
import { SUBTITLE_FONTS, SUBTITLE_SIZE } from '@/lib/schema';
import type { Preset, Storyboard, SubtitlePreset, SubtitleStyle } from '@/lib/schema';
import { applySubtitlePreset, legible, sameStyle, subtitleDefaults, subtitleStyle } from '@/lib/subtitle';
import { boxStyle, isLight, parseColor, subtitleLook, wordStyle } from '@/remotion/subtitle-look';
import { rgba } from '@/remotion/theme';

const POSITION = { bottom: 'Κάτω', center: 'Κέντρο', top: 'Πάνω' } as const;
const MODE = { classic: 'Classic', box: 'Box / Pill', karaoke: 'Karaoke', outline: 'Outline', neon: 'Neon' } as const;
const ANIM = { none: 'Καμία', fade: 'Fade', pop: 'Pop' } as const;

function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: Record<T, string>; value: T | null; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className="label">{label}</p>
      <div className="grid grid-cols-3 gap-2">{(Object.entries(options) as [T, string][]).map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`rounded-sm border px-1 py-1.5 text-[13px] ${value === k ? 'border-olive text-olive' : 'border-line hover:border-mute'}`}>{l}</button>
      ))}</div>
    </div>
  );
}

/** Ίδιες συναρτήσεις με το βίντεο, σε μικρογραφία. */
function Sample({ style, preset }: { style: SubtitleStyle; preset: Preset }) {
  const look = subtitleLook(style, preset), size = Math.max(38, Math.min(54, style.fontSize));
  return (
    <span aria-hidden className="relative block h-14 overflow-hidden bg-linear-to-br from-[#6d5a47] to-[#23201d]">
      <span lang="el" style={{ position: 'absolute', left: '50%', top: '50%', whiteSpace: 'nowrap', transform: `translate(-50%, -50%) scale(.37)${look.paper ? ' rotate(1deg)' : ''}`, ...boxStyle(look, size), fontSize: size, lineHeight: 1.28 }}>
        <span style={wordStyle(look, false, false)}>Καλή</span>{' '}<span style={wordStyle(look, true, true, 1.12)}>όρεξη</span>
      </span>
    </span>
  );
}

export function SubtitlePanel({ sb, preset, presets, onChange, onSave, onDelete }: { sb: Storyboard; preset: Preset; presets: SubtitlePreset[]; onChange: (s: SubtitleStyle) => void; onSave: (p: Omit<SubtitlePreset, 'id' | 'builtin'>) => Promise<string>; onDelete: (id: string) => Promise<void> }) {
  const st = subtitleStyle(sb, preset), def = subtitleDefaults(preset, sb.accentColor), look = subtitleLook(st, preset);
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState('');
  const set = (p: Partial<SubtitleStyle>) => onChange({ ...st, ...p });
  const source = presets.find((p) => p.id === st.presetId);
  const origin = source ? applySubtitlePreset(source, sb.accentColor) : st.presetId ? null : def;
  const changed = !origin || !sameStyle(st, origin);
  const highlights = st.styleMode === 'karaoke' || st.styleMode === 'neon' || !!look.effect;
  const bg = parseColor(look.background);

  // Ό,τι δεν ταιριάζει στον νέο τρόπο φεύγει, ώστε το κείμενο να μένει ευανάγνωστο.
  const setMode = (styleMode: SubtitleStyle['styleMode']) => {
    let next = legible({ ...st, styleMode }, preset);
    if (styleMode !== 'karaoke' && styleMode !== 'outline') next = { ...next, strokeColor: null };
    if (next.backgroundColor) {
      const light = isLight(next.textColor), paperLight = isLight(parseColor(next.backgroundColor).hex);
      if (styleMode === 'box' && light === paperLight) next = { ...next, textColor: paperLight ? '#1C1917' : '#FFFFFF' };
      if (styleMode !== 'box' && st.styleMode === 'box' && !light) next = { ...next, textColor: '#FFFFFF' };
    }
    if (next.shadow === 'none' && styleMode !== 'box') next = { ...next, shadow: 'soft' };
    onChange(next);
  };
  const setBackground = (hex: string, alpha: number) => set({ backgroundColor: alpha >= 1 ? hex : rgba(hex, alpha) });

  const save = async () => {
    if (!name?.trim()) return;
    setBusy(true); setError('');
    // Γράφονται οι πραγματικές τιμές, ώστε να φαίνεται ίδιο και σε project με άλλο video preset.
    const { presetId: _p, ...style } = st;
    try {
      const id = await onSave({
        ...style, name: name.trim(), description: '',
        fontFamily: look.family as SubtitleStyle['fontFamily'], fontWeight: look.weight, uppercase: look.uppercase, backgroundColor: look.box ? look.background : st.backgroundColor, strokeColor: look.stroke, borderRadius: look.radius,
        shadow: st.shadow ?? (look.paper ? 'paper' : look.box ? 'none' : look.strongByDefault ? 'strong' : 'soft'), effect: look.effect ?? 'none', animation: st.animation ?? (look.karaoke || look.effect === 'keyword' ? 'pop' : 'none'),
        // Αν το highlight ακολουθούσε το χρώμα έμφασης, θα το ακολουθεί και στα επόμενα projects.
        highlightColor: source?.highlightColor === 'accent' && st.highlightColor.toLowerCase() === sb.accentColor.toLowerCase() ? 'accent' : st.highlightColor,
      });
      setName(null);
      return id;
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const remove = async (id: string) => { setBusy(true); setError(''); try { await onDelete(id); } catch (e) { setError((e as Error).message); } finally { setBusy(false); setConfirm(''); } };
  const chip = (key: string, label: string, title: string, style: SubtitleStyle, on: boolean, custom: boolean) => (
    <div key={key} className="relative">
      <button type="button" title={title} aria-pressed={on} onClick={() => onChange(style)} className={`block w-full overflow-hidden rounded-sm border text-left ${on ? 'border-olive' : 'border-line hover:border-mute'}`}>
        <Sample style={style} preset={preset} />
        <span className={`block truncate px-2 py-1 text-xs ${on ? 'text-olive' : 'text-mute'} ${custom ? 'pr-7' : ''}`}>{label}{on && changed ? ' *' : ''}</span>
      </button>
      {custom && <button type="button" disabled={busy} aria-label={confirm === key ? `Σίγουρα διαγραφή ${label};` : `Διαγραφή ${label}`} onBlur={() => setConfirm('')} onClick={() => (confirm === key ? void remove(key) : setConfirm(key))} className={`absolute right-0 bottom-0 px-2 py-1 text-xs ${confirm === key ? 'bg-panel text-brick' : 'text-mute hover:text-bone'}`}>{confirm === key ? 'Σίγουρα;' : '✕'}</button>}
    </div>
  );

  return (
    <section aria-labelledby="sub-h" className="mt-5 space-y-3 border-t border-line pt-4">
      <div className="flex min-h-8 items-center justify-between"><h2 id="sub-h" className="font-semibold">Υπότιτλοι</h2>{changed && <button type="button" className="btn" onClick={() => onChange(origin ?? def)}>Επαναφορά</button>}</div>
      <div role="group" aria-label="Subtitle presets" className="grid grid-cols-2 gap-2">
        {chip('', 'Του video preset', `Η εμφάνιση του ${preset.label}`, def, !st.presetId, false)}
        {presets.map((p) => chip(p.id, p.name, p.id === preset.defaultSubtitlePresetId ? `${p.description} Προτείνεται για ${preset.label}.` : p.description, applySubtitlePreset(p, sb.accentColor), st.presetId === p.id, !p.builtin))}
      </div>
      {name === null ? <button type="button" className="btn w-full border-dashed py-2" onClick={() => { setName(''); setError(''); }}>+ Αποθήκευση ως Preset</button> : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <input aria-label="Όνομα preset" autoFocus className="field min-w-0 flex-1" maxLength={40} placeholder="Όνομα preset" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} onKeyDown={(e) => e.key === 'Escape' && setName(null)} />
          <button className="btn" disabled={busy || !name.trim()}>Αποθήκευση</button><button type="button" className="btn" aria-label="Ακύρωση αποθήκευσης" onClick={() => setName(null)}>✕</button>
        </form>
      )}
      {error && <p role="alert" className="text-[13px] text-brick">{error}</p>}
      <Choice label="Θέση" options={POSITION} value={st.position} onChange={(position) => set({ position })} />
      {st.position !== 'bottom' && <p className="text-xs text-mute">Σε σκηνές με κάρτα μένουν κάτω, για να μην την καλύπτουν.</p>}
      <Choice label="Τρόπος εμφάνισης" options={MODE} value={st.styleMode} onChange={setMode} />
      <div><label className="label" htmlFor="sub-size">Μέγεθος {st.fontSize}px</label><input id="sub-size" type="range" min={SUBTITLE_SIZE.min} max={SUBTITLE_SIZE.max} step={1} className="w-full accent-olive" value={st.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="sub-font">Γραμματοσειρά</label><select id="sub-font" className="field" value={look.family} onChange={(e) => set({ fontFamily: e.target.value as SubtitleStyle['fontFamily'] })}>{SUBTITLE_FONTS.map((f) => <option key={f} value={f}>{f.replace(' Variable', '')}</option>)}</select></div>
        <div><label className="label" htmlFor="sub-weight">Πάχος</label><select id="sub-weight" className="field" value={look.weight} onChange={(e) => set({ fontWeight: Number(e.target.value) })}>{[...new Set([400, 500, 600, 700, 800, look.weight])].sort((a, b) => a - b).map((w) => <option key={w} value={w}>{w}</option>)}</select></div>
      </div>
      <label className="flex items-center gap-2 text-[13px]"><input id="sub-upper" type="checkbox" className="accent-olive" checked={look.uppercase} onChange={(e) => set({ uppercase: e.target.checked })} /> Κεφαλαία</label>
      <div className="grid grid-cols-2 gap-3">
        {([['textColor', 'Κείμενο', false], ['highlightColor', st.styleMode === 'neon' ? 'Λάμψη' : 'Highlight', !highlights]] as const).map(([k, l, off]) => (
          <label key={k} className={`flex items-center gap-2 text-[13px] ${off ? 'text-mute/60' : 'text-mute'}`} title={off ? 'Φαίνεται στο Karaoke και στο Neon' : undefined}><input id={`sub-${k}`} type="color" disabled={off} className="h-9 w-11 flex-none rounded-sm border border-line bg-field disabled:opacity-40" value={st[k]} onChange={(e) => set({ [k]: e.target.value })} />{l}</label>
        ))}
        {look.box && <label className="flex items-center gap-2 text-[13px] text-mute"><input id="sub-bg" type="color" className="h-9 w-11 flex-none rounded-sm border border-line bg-field" value={bg.hex} onChange={(e) => setBackground(e.target.value, bg.alpha)} />Φόντο</label>}
        {(look.stroke || st.styleMode === 'karaoke') && <div className="flex items-center gap-2 text-[13px] text-mute"><input id="sub-stroke" aria-label="Χρώμα περιγράμματος" type="color" className="h-9 w-11 flex-none rounded-sm border border-line bg-field" value={look.stroke ?? '#000000'} onChange={(e) => set({ strokeColor: e.target.value })} />Περίγραμμα{st.strokeColor && st.styleMode !== 'outline' && <button type="button" aria-label="Χωρίς περίγραμμα" className="px-1 hover:text-bone" onClick={() => set({ strokeColor: null })}>✕</button>}</div>}
      </div>
      {look.box && <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="sub-alpha">Αδιαφάνεια {Math.round(bg.alpha * 100)}%</label><input id="sub-alpha" type="range" min={0.1} max={1} step={0.01} className="w-full accent-olive" value={bg.alpha} onChange={(e) => setBackground(bg.hex, Number(e.target.value))} /></div>
        <div><label className="label" htmlFor="sub-radius">Γωνίες {look.radius}px</label><input id="sub-radius" type="range" min={0} max={60} step={1} className="w-full accent-olive" value={look.radius} onChange={(e) => set({ borderRadius: Number(e.target.value) })} /></div>
      </div>}
      <Choice label="Κίνηση" options={ANIM} value={st.animation} onChange={(animation) => set({ animation })} />
    </section>
  );
}
