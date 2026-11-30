'use client';
import { useRef, useState } from 'react';
import type { Brand, BrandProps } from '@/lib/brand';
import { api } from './api';
import { Modal } from './Modal';

const CORNER = { 'top-right': 'Πάνω δεξιά', 'bottom-right': 'Κάτω δεξιά', 'bottom-left': 'Κάτω αριστερά' } as const;

export function BrandSettings({ value, onChange, onClose }: { value: BrandProps; onChange: (b: BrandProps) => void; onClose: () => void }) {
  const [b, setB] = useState<Brand>(value.brand);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hasLogo = !!value.logoUrl;
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(''); try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const upload = (file?: File | null) => { if (file) void run(async () => { const f = new FormData(); f.set('file', file); const r = await api<BrandProps>('/api/brand/logo', 'POST', f); onChange(r); setB((x) => ({ ...x, logo: r.brand.logo })); }); };
  const remove = () => run(async () => { const r = await api<BrandProps>('/api/brand/logo', 'DELETE'); onChange(r); setB((x) => ({ ...x, logo: null, watermark: { ...x.watermark, enabled: false } })); });
  const save = (e: React.FormEvent) => { e.preventDefault(); void run(async () => { onChange(await api<BrandProps>('/api/brand', 'PUT', b)); onClose(); }); };
  const wm = (p: Partial<Brand['watermark']>) => setB((x) => ({ ...x, watermark: { ...x.watermark, ...p } }));
  const out = (p: Partial<Brand['outro']>) => setB((x) => ({ ...x, outro: { ...x.outro, ...p } }));
  return (
    <Modal title="Brand Settings" onClose={onClose}>
      <form onSubmit={save} className="space-y-8">
        <section className="space-y-4">
          <h3 className="font-semibold">Logo και watermark</h3>
          <div className="grid items-center gap-5 sm:grid-cols-[220px_1fr]">
            <div role="button" tabIndex={0} aria-label="Ανέβασμα logo" onClick={() => input.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOver(false); upload(e.dataTransfer.files[0]); }}
              style={hasLogo ? { background: value.brand.logo?.tone === 'dark' ? '#f2efe8' : '#2b2e29' } : undefined} className={`grid h-32 place-items-center border p-4 ${over ? 'border-olive' : hasLogo ? 'border-line' : 'border-dashed border-mute/60'}`}>
              {hasLogo ? <img src={value.logoUrl!} alt="Το logo σου" className="max-h-24 max-w-full object-contain" /> : <span className="text-center text-[13px] text-mute">Σύρε PNG ή SVG εδώ, ή κλικ</span>}
            </div>
            <div className="space-y-3">
              {hasLogo && <div className="flex gap-2"><button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>Αλλαγή</button><button type="button" className="btn" disabled={busy} onClick={remove}>Αφαίρεση</button></div>}
              <label className="flex items-center gap-2"><input id="wm-on" type="checkbox" className="accent-olive" disabled={!hasLogo} checked={b.watermark.enabled} onChange={(e) => wm({ enabled: e.target.checked })} /> Watermark σε όλα τα βίντεο</label>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="wm-corner">Γωνία</label><select id="wm-corner" className="field" disabled={!b.watermark.enabled} value={b.watermark.corner} onChange={(e) => wm({ corner: e.target.value as Brand['watermark']['corner'] })}>{Object.entries(CORNER).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                <div><label className="label" htmlFor="wm-op">Ορατότητα {Math.round(b.watermark.opacity * 100)}%</label><input id="wm-op" type="range" min={0.2} max={1} step={0.05} disabled={!b.watermark.enabled} className="mt-2 w-full accent-olive" value={b.watermark.opacity} onChange={(e) => wm({ opacity: Number(e.target.value) })} /></div>
              </div>
            </div>
          </div>
          <input ref={input} type="file" hidden accept=".png,.svg,image/png,image/svg+xml" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
        </section>
        <section className="space-y-4">
          <h3 className="font-semibold">Κάρτα κλεισίματος</h3>
          <div><label className="label" htmlFor="out-text">Κείμενο</label><input id="out-text" className="field" maxLength={160} value={b.outro.text} onChange={(e) => out({ text: e.target.value })} placeholder="Βρες ολόκληρη τη συνταγή στο" /></div>
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <div><label className="label" htmlFor="out-url">URL</label><input id="out-url" className="field" maxLength={120} value={b.outro.url} onChange={(e) => out({ url: e.target.value, ...(e.target.value.trim() ? {} : { enabled: false }) })} placeholder="www.example.gr" /></div>
            <div><label className="label" htmlFor="out-d">Διάρκεια (δευτ.)</label><select id="out-d" className="field" value={b.outro.durationInSeconds} onChange={(e) => out({ durationInSeconds: Number(e.target.value) })}>{[...new Set([3, 4, 5, 6, 8, b.outro.durationInSeconds])].sort((x, y) => x - y).map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
          </div>
          <label className="flex items-center gap-2"><input id="out-on" type="checkbox" className="accent-olive" disabled={!b.outro.url.trim()} checked={b.outro.enabled} onChange={(e) => out({ enabled: e.target.checked })} /> Προσθήκη Brand Outro στο τέλος του βίντεο</label>
        </section>
        {error && <p role="alert" className="border border-brick px-3 py-2 text-brick">{error}</p>}
        <footer className="flex items-center justify-end gap-3"><p className="mr-auto text-[13px] text-mute">Ισχύει για όλα τα projects</p><button type="button" className="btn py-2" onClick={onClose}>Άκυρο</button><button className="btn-main" disabled={busy}>Αποθήκευση</button></footer>
      </form>
    </Modal>
  );
}
