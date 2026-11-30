'use client';
import { useEffect, useRef, useState } from 'react';
import type { Aspect, Preset } from '@/lib/schema';
import { recipeToText, type ImportedRecipe } from '@/lib/recipe-text';
import { api } from './api';
import { Modal } from './Modal';

type Result = { slug: string; notes: string[]; provider: 'api' | 'cli' };
const DRAFT = 'new-project-draft';

export function NewProject({ presets, onClose, onCreated }: { presets: Preset[]; onClose: () => void; onCreated: (r: Result) => void }) {
  const [f, setF] = useState(() => { const base = { title: '', preset: 'recipe-editorial', aspectRatio: '16:9' as Aspect, source: '', recipeUrl: '' }; try { return { ...base, ...JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') } as typeof base; } catch { return base; } });
  const [provider, setProvider] = useState<'api' | 'cli' | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [imported, setImported] = useState<{ source: ImportedRecipe['source']; partial: boolean; previous: { title: string; source: string; recipeUrl: string } } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const importAbort = useRef<AbortController | null>(null);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  useEffect(() => { api<{ provider: 'api' | 'cli' | null }>('/api/projects/generate').then((r) => setProvider(r.provider)).catch((e) => setError(e.message)); return () => { abort.current?.abort(); importAbort.current?.abort(); }; }, []);
  // Αν κλείσει κατά λάθος, το κείμενο που επικόλλησες δεν χάνεται.
  useEffect(() => { try { sessionStorage.setItem(DRAFT, JSON.stringify(f)); } catch {} }, [f]);
  useEffect(() => { if (!busy) return; const t0 = Date.now(), t = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 1000); return () => clearInterval(t); }, [busy]);

  const importUrl = async () => {
    if (importing || busy) return;
    if (!url.trim()) { setImportError('Βάλε το URL της συνταγής'); return; }
    setImportError(''); setImporting(true);
    const ctl = (importAbort.current = new AbortController());
    try {
      const r = await api<ImportedRecipe>('/api/recipes/fetch-url', 'POST', { url }, ctl.signal);
      setImported({ source: r.source, partial: r.source === 'json-ld' && (!r.ingredients.length || !r.instructions.length), previous: { title: f.title, source: f.source, recipeUrl: f.recipeUrl } });
      set({ title: r.title || f.title, source: recipeToText(r), recipeUrl: r.url });
    } catch (err) { if (!ctl.signal.aborted) setImportError((err as Error).message); } finally { if (!ctl.signal.aborted) setImporting(false); }
  };
  const undoImport = () => { if (imported) set(imported.previous); setImported(null); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSecs(0); setBusy(true);
    const ctl = (abort.current = new AbortController());
    try {
      const res = await fetch('/api/projects/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(f), signal: ctl.signal });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? `Σφάλμα ${res.status}`);
      try { sessionStorage.removeItem(DRAFT); } catch {}
      onCreated(json as Result);
    } catch (err) { if (!ctl.signal.aborted) setError(err instanceof TypeError ? 'Ο server δεν απαντά' : (err as Error).message); } finally { setBusy(false); }
  };
  const preset = presets.find((p) => p.id === f.preset);
  const close = () => { abort.current?.abort(); onClose(); };
  return (
    <Modal title="Νέο Project" onClose={close}>
      <form onSubmit={submit} className="space-y-5">
        <fieldset disabled={busy || importing} className="space-y-5 disabled:opacity-50">
          <div className="border-b border-line pb-5">
            <label className="label" htmlFor="np-url">Εισαγωγή από URL συνταγής</label>
            <div className="flex gap-2">
              {/* Όχι type="url": μέσα στην ίδια φόρμα θα μπλόκαρε τη δημιουργία. */}
              <input id="np-url" className="field min-w-0 flex-1" inputMode="url" autoComplete="off" spellCheck={false} maxLength={2048} value={url} aria-invalid={!!importError} aria-describedby={importError ? 'np-url-error' : undefined}
                onChange={(e) => { setUrl(e.target.value); setImportError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void importUrl(); } }} placeholder="https://…" />
              <button type="button" className="btn" onClick={() => void importUrl()}>{importing ? 'Φέρνω…' : 'Φέρε Συνταγή'}</button>
            </div>
            {f.recipeUrl && <p className="mt-1.5 flex items-center gap-2 text-xs text-mute"><span className="min-w-0 truncate">Το QR του outro θα δείχνει: {f.recipeUrl}</span><button type="button" className="flex-none underline hover:text-bone" onClick={() => set({ recipeUrl: '' })}>Αφαίρεση</button></p>}
            {importError && <p id="np-url-error" role="alert" className="mt-1.5 text-[13px] text-brick">{importError}</p>}
          </div>
          <div><label className="label" htmlFor="np-title">Τίτλος</label><input id="np-title" className="field text-base" required maxLength={120} autoFocus autoComplete="off" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="π.χ. Σπανακόρυζο λεμονάτο" /></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="label" htmlFor="np-preset">Preset</label><select id="np-preset" className="field" value={f.preset} onChange={(e) => set({ preset: e.target.value })}>{presets.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select><p className="mt-1.5 text-xs text-mute">{preset?.description}</p></div>
            <fieldset><legend className="label">Αρχικό format</legend><div className="grid grid-cols-2 gap-2">
              {([['16:9', 'Web'], ['9:16', 'Reels, Shorts']] as const).map(([v, l]) => <label key={v} className={`cursor-pointer rounded-sm border px-2 py-2 text-center has-focus-visible:outline-2 has-focus-visible:outline-olive ${f.aspectRatio === v ? 'border-olive text-olive' : 'border-line hover:border-mute'}`}><input type="radio" name="np-aspect" className="sr-only" checked={f.aspectRatio === v} onChange={() => set({ aspectRatio: v })} />{v}<span className="block text-xs text-mute">{l}</span></label>)}
            </div></fieldset>
          </div>
          <div>
            <div role="status">{imported && <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className={`rounded-sm border px-2 py-0.5 ${imported.source === 'json-ld' ? 'border-olive text-olive' : 'border-line text-bone'}`}>{imported.source === 'json-ld' ? 'Εξαγωγή μέσω Recipe Schema' : 'Εξαγωγή κειμένου άρθρου'}</span>
              <span className="text-mute">{imported.partial ? 'Το schema ήταν ελλιπές και προστέθηκε το κείμενο της σελίδας. Έλεγξέ το.' : 'Έλεγξε το κείμενο πριν τη δημιουργία.'}</span>
              <button type="button" className="ml-auto text-mute underline hover:text-bone" onClick={undoImport}>Αναίρεση</button>
            </div>}</div>
            <label className="label" htmlFor="np-source">Συνταγή (υλικά και εκτέλεση) ή θέμα</label><textarea id="np-source" className="field min-h-64 resize-y" required minLength={20} maxLength={40000} value={f.source} onChange={(e) => set({ source: e.target.value })} placeholder={'Υλικά\n250 γρ. φάβα\n…\n\nΕκτέλεση\n…'} /></div>
        </fieldset>
        {error && <p role="alert" className="border border-brick px-3 py-2 text-brick">{error}</p>}
        {provider === null && <p role="alert" className="text-brick">Βάλε ANTHROPIC_API_KEY στο studio-app/.env.local ή εγκατάστησε το claude CLI.</p>}
        <footer className="flex flex-wrap items-center justify-end gap-3">
          <p role="status" className="mr-auto text-[13px] text-mute">{importing ? 'Διαβάζω τη σελίδα της συνταγής…' : busy ? `Το Claude γράφει το storyboard… ${secs} δευτ.` : provider === 'api' ? 'Μέσω Anthropic API' : provider === 'cli' ? 'Μέσω του τοπικού claude CLI, συνήθως 30 έως 90 δευτ.' : ''}</p>
          <button type="button" className="btn py-2" onClick={busy ? () => abort.current?.abort() : close}>Ακύρωση</button>
          <button className="btn-main" disabled={busy || importing || !provider}>{busy ? 'Δημιουργία…' : 'Δημιουργία project'}</button>
        </footer>
      </form>
    </Modal>
  );
}
