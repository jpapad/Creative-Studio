'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioIsStale, finalName, FPS } from '@/lib/schema';
import { applyPreset, enforceRules, restyle, withAccent } from '@/lib/theme';
import type { Aspect, MusicTrack, Preset, Project, ProjectSummary, Scene, Storyboard, SubtitlePreset } from '@/lib/schema';
import { api, ApiError } from './api';
import type { BrandProps } from '@/lib/brand';
import { timeline } from '@/lib/timeline';
import { BumperPanel, type Sfx } from './BumperPanel';
import { BrandSettings } from './BrandSettings';
import { NewProject } from './NewProject';
import { applySubtitlePreset } from '@/lib/subtitle';
import { StepPanel } from './StepPanel';
import { autoNumber, isStep, setStep } from '@/lib/steps';
import { SubtitlePanel } from './SubtitlePanel';
import { ListField, SceneCard, type SceneActions } from './SceneCard';

const Preview = dynamic(() => import('./Preview'), { ssr: false, loading: () => <div className="aspect-video bg-black" /> });
type Render = { stage: string; progress: number; label?: string; error?: string };
const VIEWS: [Aspect, string][] = [['16:9', '16:9 (Web)'], ['9:16', '9:16 (Reels/Shorts)']];
const isRendering = (r: Render) => r.stage === 'bundle' || r.stage === 'render';

export function Studio({ initialSlug }: { initialSlug: string | null }) {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [sfx, setSfx] = useState<Sfx[]>([]);
  const [tab, setTab] = useState<'subtitles' | 'steps' | 'bumpers'>('subtitles');
  const [subs, setSubs] = useState<SubtitlePreset[]>([]);
  const [eleven, setEleven] = useState({ key: false, voice: false });
  const [project, setProject] = useState<Project | null>(null);
  const [sb, setSb] = useState<Storyboard | null>(null);
  const [status, setStatus] = useState<'saved' | 'dirty' | 'saving' | 'conflict' | 'failed'>('saved');
  const [error, setError] = useState('');
  const [seek, setSeek] = useState<{ index: number; n: number; at?: 'intro' | 'outro' } | null>(null);
  const [activeId, setActiveId] = useState('');
  const [music, setMusic] = useState<MusicTrack[] | null>(null);
  const [view, setView] = useState<Aspect>('16:9');
  const [brand, setBrand] = useState<BrandProps | null>(null);
  const [modal, setModal] = useState<'new' | 'brand' | null>(null);
  const [notes, setNotes] = useState<{ slug: string; items: string[] } | null>(null);
  const [structural, setStructural] = useState(false);
  const [batch, setBatch] = useState('');
  const [packing, setPacking] = useState('');
  const [render, setRender] = useState<Render>({ stage: 'idle', progress: 0 });

  // Refs: η ουρά διαβάζει πάντα την τελευταία κατάσταση.
  const draft = useRef<Storyboard | null>(null), slugRef = useRef(''), rev = useRef(''), version = useRef(0), savedVersion = useRef(0), conflict = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => { const p = queue.current.then(fn, fn); queue.current = p.catch(() => {}); return p; }, []);

  const show = useCallback((s: Storyboard) => { draft.current = s; setSb(s); }, []);
  const replace = useCallback((p: Project) => {
    rev.current = p.rev; slugRef.current = p.slug; savedVersion.current = version.current; conflict.current = false;
    setProject(p); show(p.storyboard); setStatus('saved');
  }, [show]);
  /** Κρατά ό,τι γράφεις τώρα, παίρνει από τον server μόνο ήχο και διάρκειες. */
  const merge = useCallback((p: Project) => {
    if (p.slug !== slugRef.current) return;
    rev.current = p.rev; setProject(p);
    const cur = draft.current!;
    show({ ...cur, scenes: cur.scenes.map((s) => { const d = p.storyboard.scenes.find((x) => x.id === s.id); return d ? { ...s, audio: d.audio, durationInSeconds: d.audio || s.audio ? d.durationInSeconds : s.durationInSeconds } : s; }) });
  }, [show]);

  const saveNow = useCallback(async (force = false) => {
    if (!draft.current || (version.current === savedVersion.current && !force)) return;
    if (conflict.current && !force) throw new Error('Το project άλλαξε στον δίσκο. Διάλεξε πρώτα ποια έκδοση κρατάς.');
    const v = version.current;
    setStatus('saving');
    try {
      const p = await api<Project>(`/api/projects/${slugRef.current}`, 'PUT', { rev: rev.current, storyboard: draft.current, force });
      savedVersion.current = v; conflict.current = false; merge(p);
      setStatus(version.current === v ? 'saved' : 'dirty');
    } catch (e) {
      if ((e as ApiError).status === 409) { conflict.current = true; setStatus('conflict'); } else setStatus('failed');
      throw e;
    }
  }, [merge]);

  const fail = useCallback((e: unknown) => setError((e as Error).message), []);
  const refreshList = useCallback(() => api<ProjectSummary[]>('/api/projects').then(setProjects).catch(fail), [fail]);
  const open = useCallback((slug: string) => enqueue(async () => {
    if (slugRef.current) await saveNow();
    const p = await api<Project>(`/api/projects/${slug}`);
    replace(p); setView(p.storyboard.aspectRatio); setError(''); setSeek(null); setActiveId(''); setRender({ stage: 'idle', progress: 0 });
    history.replaceState(null, '', `?project=${slug}`);
    const r = await api<Render>(`/api/render?slug=${slug}`); if (isRendering(r)) setRender(r);
  }).catch(fail), [enqueue, saveNow, replace, fail]);

  useEffect(() => {
    (async () => {
      const [list, conf] = await Promise.all([api<ProjectSummary[]>('/api/projects'), api<{ presets: Preset[]; eleven: { key: boolean; voice: boolean } }>('/api/presets')]);
      setProjects(list); setPresets(conf.presets); setEleven(conf.eleven);
      setMusic(await api<MusicTrack[]>('/api/music'));
      setSfx(await api<Sfx[]>('/api/sfx'));
      setBrand(await api<BrandProps>('/api/brand'));
      const first = list.find((p) => p.slug === initialSlug) ?? list.find((p) => !p.error);
      if (first && !first.error) await open(first.slug);
      // Χαλασμένο subtitle-presets.json δεν εμποδίζει το άνοιγμα του project.
      await api<{ presets: SubtitlePreset[] }>('/api/subtitle-presets').then((r) => setSubs(r.presets)).catch(fail);
    })().catch(fail);
  }, [initialSlug, open, fail]);

  // Autosave
  useEffect(() => {
    if (status !== 'dirty') return;
    const t = setTimeout(() => void enqueue(() => saveNow()).catch((e) => { if ((e as ApiError).status !== 409) fail(e); }), 700);
    return () => clearTimeout(t);
  }, [sb, status, enqueue, saveNow, fail]);

  // Όταν επιστρέφεις στο tab, φέρνει ό,τι έγραψε το skill στον δίσκο.
  useEffect(() => {
    const focus = () => {
      void refreshList();
      api<BrandProps>('/api/brand').then((b) => setBrand((old) => (JSON.stringify(old) === JSON.stringify(b) ? old : b))).catch(() => {});
      api<{ presets: SubtitlePreset[] }>('/api/subtitle-presets').then((r) => setSubs(r.presets)).catch(() => {});
      api<Sfx[]>('/api/sfx').then((m) => setSfx((old) => (JSON.stringify(old) === JSON.stringify(m) ? old : m))).catch(() => {});
      api<MusicTrack[]>('/api/music').then((m) => setMusic((old) => (JSON.stringify(old) === JSON.stringify(m) ? old : m))).catch(() => {});
      api<{ presets: Preset[]; eleven: { key: boolean; voice: boolean } }>('/api/presets').then((c) => { setPresets(c.presets); setEleven(c.eleven); }).catch(() => {});
      if (slugRef.current) void enqueue(async () => {
        if (version.current !== savedVersion.current) return;
        const v = version.current, p = await api<Project>(`/api/projects/${slugRef.current}`);
        if (version.current === v) replace(p);
      }).catch(fail);
    };
    const leave = (e: BeforeUnloadEvent) => { if (version.current !== savedVersion.current) e.preventDefault(); };
    const stray = (e: DragEvent) => e.preventDefault(); // ένα drop εκτός κάρτας να μη φύγει από τη σελίδα
    addEventListener('focus', focus); addEventListener('beforeunload', leave); addEventListener('dragover', stray); addEventListener('drop', stray);
    return () => { removeEventListener('focus', focus); removeEventListener('beforeunload', leave); removeEventListener('dragover', stray); removeEventListener('drop', stray); };
  }, [enqueue, refreshList, replace, fail]);

  // Πρόοδος render
  const rendering = isRendering(render), slug = project?.slug;
  useEffect(() => {
    if (!rendering || !slug) return;
    const t = setInterval(async () => {
      try {
        const r = await api<Render>(`/api/render?slug=${slug}`);
        if (slugRef.current !== slug) return;
        setRender(r);
        if (!isRendering(r)) { const p = await api<Project>(`/api/projects/${slug}`); setProject((c) => (c?.slug === slug ? { ...c, finals: p.finals } : c)); void refreshList(); }
      } catch { /* ο server ξεκινά ξανά */ }
    }, 800);
    return () => clearInterval(t);
  }, [rendering, slug, refreshList]);

  const edit = useCallback((fn: (s: Storyboard) => Storyboard) => {
    if (!draft.current) return;
    version.current++;
    const next = fn(draft.current), preset = presets.find((p) => p.id === next.preset);
    show(preset ? enforceRules(next, preset) : next);
    if (!conflict.current) setStatus('dirty');
  }, [show, presets]);
  const patch = (p: Partial<Storyboard>) => edit((s) => ({ ...s, ...p }));
  const patchScene = (id: string, p: Partial<Scene>) => edit((s) => ({ ...s, scenes: s.scenes.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const presetOf = (id: string) => presets.find((p) => p.id === id);

  // Χωρίς την αναμονή του autosave: γράφεται αμέσως στο storyboard.json.
  const changePreset = (next: Preset) => {
    edit((s) => applyPreset(s, next, presets, subs));
    void enqueue(() => saveNow()).catch((e) => { if ((e as ApiError).status !== 409) fail(e); });
  };
  const changeAspect = (a: Aspect) => { setView(a); edit((s) => ({ ...s, aspectRatio: a, scenes: s.scenes.map((x) => ({ ...x, midjourneyPrompt: x.midjourneyPrompt.replace(/--(ar|aspect)\s+\d+:\d+/g, `--ar ${a}`) })) })); };

  /** Κάθε ενέργεια στον server περιμένει πρώτα να σωθούν οι αλλαγές. */
  const server = (call: (slug: string) => Promise<Project>) => enqueue(async () => { await saveNow(); merge(await call(slugRef.current)); });
  const tts = (sceneId: string) => server((s) => api<Project>('/api/audio', 'POST', { slug: s, sceneId }));
  const form = (s: string, sceneId: string, file: File) => { const f = new FormData(); f.set('slug', s); f.set('sceneId', sceneId); f.set('file', file); return f; };
  const actions = (scene: Scene, i: number): SceneActions => ({
    patch: (p) => patchScene(scene.id, p),
    image: (f) => server((s) => api<Project>('/api/images', 'POST', form(s, scene.id, f))),
    audio: (f) => (f ? server((s) => api<Project>('/api/audio', 'POST', form(s, scene.id, f))) : tts(scene.id)),
    clearAudio: () => server((s) => api<Project>('/api/audio', 'DELETE', { slug: s, sceneId: scene.id })),
    op: (op) => { setStructural(true); return enqueue(async () => { await saveNow(); replace(await api<Project>(`/api/projects/${slugRef.current}/scenes`, 'POST', { op, id: scene.id })); }).finally(() => setStructural(false)); },
    // Εκτός ουράς: όσο γράφει το Claude, το autosave συνεχίζει.
    prompt: async () => {
      const own = slugRef.current;
      await enqueue(() => saveNow());
      const r = await api<{ midjourneyPrompt: string; stageTag: string | null }>(`/api/projects/${own}/scenes/prompt`, 'POST', { id: scene.id });
      if (slugRef.current !== own) return;
      // Αν άλλαξε στο μεταξύ preset ή format, το στυλ ακολουθεί το τωρινό.
      edit((s) => { const p = presetOf(s.preset); return { ...s, scenes: s.scenes.map((x) => (x.id === scene.id ? { ...x, midjourneyPrompt: p ? restyle(r.midjourneyPrompt, p, s.aspectRatio, presets) : r.midjourneyPrompt, /* Ό,τι έγραψες εσύ δεν αντικαθίσταται. */ stageTag: x.stageTag?.trim() || !isStep(x) ? x.stageTag : r.stageTag } : x)) }; });
    },
    step: (on) => edit((s) => setStep(s, scene.id, on)),
    renumber: () => { if (draft.current && autoNumber(draft.current) !== draft.current) edit(autoNumber); },
    select: () => { if (activeId !== scene.id) { setActiveId(scene.id); setSeek((x) => ({ index: i, n: (x?.n ?? 0) + 1 })); } },
    error: setError,
  });

  const pending = sb?.scenes.filter((s) => s.narration.trim() && !s.audio) ?? [];
  const stale = sb?.scenes.filter(audioIsStale).length ?? 0;
  const generateAll = async () => {
    const own = slugRef.current; setError('');
    try { for (const [i, s] of pending.entries()) { if (slugRef.current !== own) break; setBatch(`Audio ${i + 1} από ${pending.length}…`); await tts(s.id); } } catch (e) { fail(e); } finally { setBatch(''); }
  };
  const startRender = (mode: 'active' | 'both') => { setError(''); void enqueue(async () => { await saveNow(); setRender(await api<Render>('/api/render', 'POST', { slug: slugRef.current, mode, format: view })); }).catch(fail); };
  const publish = async () => {
    const own = slugRef.current; setError(''); setPacking(own);
    try {
      await enqueue(() => saveNow());
      const r = await api<{ pack: Project['pack']; warning: string }>(`/api/projects/${own}/publish`, 'POST', {});
      setProject((c) => (c?.slug === own ? { ...c, pack: r.pack } : c));
      if (r.warning && slugRef.current === own) setError(r.warning);
    } catch (e) { fail(e); } finally { setPacking(''); }
  };
  const addLast = () => { const last = sb?.scenes.at(-1); if (last) actions(last, 0).op('add').then(() => setSeek((x) => ({ index: draft.current!.scenes.length - 1, n: (x?.n ?? 0) + 1 }))).catch(fail); };

  const preset = sb && presetOf(sb.preset);
  const track = (sb?.music && music?.find((m) => m.file === sb.music!.file)) || null;
  // Η προβολή αλλάζει μόνο το preview και το render. Τα prompts ακολουθούν το format του project.
  const viewed = useMemo(() => sb && { ...sb, aspectRatio: view }, [sb, view]);
  const elevenReady = eleven.key && eleven.voice;
  const missing = project ? project.assets.filter((a) => !a.image).length : 0;
  const tl = sb && timeline(sb, brand?.brand), seconds = tl ? tl.total / FPS : 0;
  const sfxMap = useMemo(() => Object.fromEntries(sfx.map((s) => [s.file, s.url])), [sfx]);
  const missingSfx = tl ? [tl.intro, tl.outro].filter((c) => c.enabled && c.sfx && !sfx.some((s) => s.file === c.sfx)).map((c) => c.sfx) : [];
  const previewAt = (at: 'intro' | 'outro') => setSeek((x) => ({ index: 0, n: (x?.n ?? 0) + 1, at }));

  return (
    <div className="flex min-h-screen flex-col lg:grid lg:h-screen lg:grid-cols-[232px_minmax(0,1fr)_minmax(340px,32vw)] lg:overflow-hidden">
      <aside className="border-line p-5 lg:overflow-y-auto lg:border-r">
        <h1 className="mb-5 font-serif text-2xl">Creative Studio</h1>
        <div className="mb-7 space-y-2"><button className="btn-main w-full" disabled={!!batch} onClick={() => setModal('new')}>+ Νέο Project</button><button className="btn w-full" onClick={() => setModal('brand')}>Brand Settings</button></div>
        <nav aria-label="Projects" className="mb-8">
          <h2 className="label">Projects</h2>
          {projects?.length === 0 && <p className="text-mute">Κανένα ακόμη. Πάτησε «+ Νέο Project» ή ζήτησε ένα βίντεο από το Claude.</p>}
          {projects?.map((p) => (
            <button key={p.slug} disabled={!!p.error || !!batch} title={p.error} onClick={() => p.slug !== slug && void open(p.slug)} aria-current={p.slug === slug} className={`-mx-2 block w-[calc(100%+1rem)] rounded-sm px-2 py-2 text-left ${p.slug === slug ? 'bg-field' : 'hover:bg-panel'}`}>
              <span className="block leading-snug">{p.slug === slug ? sb?.title || p.slug : p.title || p.slug}</span>
              <span className={`text-xs ${p.error ? 'text-brick' : 'text-mute'}`}>{p.error ? 'Σφάλμα στο storyboard.json' : `${p.slug === slug ? project!.assets.length - missing : p.images}/${p.slug === slug ? project!.assets.length : p.scenes} εικόνες`}</span>
            </button>
          ))}
        </nav>
        {sb && <>
          <fieldset className="mb-8"><legend className="label">Format εικόνων (--ar)</legend>
            <div className="grid grid-cols-2 gap-2">
              {([['16:9', 'Σελίδα', 'h-4 w-7'], ['9:16', 'Reels, Shorts', 'h-7 w-4']] as const).map(([a, l, shape]) => (
                <button key={a} aria-pressed={sb.aspectRatio === a} onClick={() => changeAspect(a)} className={`flex flex-col items-center gap-1 rounded-sm border px-1 py-2.5 ${sb.aspectRatio === a ? 'border-olive text-olive' : 'border-line hover:border-mute'}`}>
                  <span className="grid h-8 place-items-center"><span className={`${shape} border-2 border-current`} /></span><span>{a}</span><span className="text-xs text-mute">{l}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset><legend className="label">Preset</legend>
            {presets.map((p) => (
              <button key={p.id} title={p.description} aria-pressed={sb.preset === p.id} onClick={() => sb.preset !== p.id && changePreset(p)} className={`-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-sm px-2 py-1.5 text-left ${sb.preset === p.id ? 'bg-field text-olive' : 'hover:bg-panel'}`}>
                <span className="flex h-6 w-9 flex-none border border-line" style={{ background: p.colors.background }}><span className="ml-auto w-3" style={{ background: p.colors.accent }} /></span>
                <span style={{ fontFamily: `"${p.fonts.display}"` }} className="text-[15px]">{p.label}</span>
              </button>
            ))}
          </fieldset>
        </>}
      </aside>

      <main className="order-last px-5 pb-16 lg:order-none lg:overflow-y-auto lg:px-8" inert={structural}>
        {error && <div role="alert" className="sticky top-0 z-20 -mx-2 mt-3 flex items-start gap-3 border border-brick bg-ink px-3 py-2 text-brick"><span className="flex-1">{error}</span><button aria-label="Κλείσιμο" onClick={() => setError('')}>✕</button></div>}
        {status === 'conflict' && <div role="alert" className="sticky top-0 z-20 mt-3 flex flex-wrap items-center gap-3 border border-brick bg-ink px-3 py-2"><span className="flex-1">Το storyboard.json άλλαξε στον δίσκο όσο το επεξεργαζόσουν.</span>
          <button className="btn" onClick={() => void enqueue(async () => replace(await api<Project>(`/api/projects/${slugRef.current}`))).catch(fail)}>Φόρτωσε του δίσκου</button>
          <button className="btn" onClick={() => void enqueue(() => saveNow(true)).catch(fail)}>Κράτα τα δικά μου</button></div>}
        {notes && notes.slug === slug && notes.items.length > 0 && <div role="status" className="mt-5 flex items-start gap-3 border border-line bg-panel px-4 py-3"><div className="flex-1"><p className="mb-1 font-semibold">Σημειώσεις από το Claude, για έλεγχο</p><ul className="list-disc space-y-1 pl-4 text-mute">{notes.items.map((n, i) => <li key={i}>{n}</li>)}</ul></div><button aria-label="Κλείσιμο σημειώσεων" onClick={() => setNotes(null)}>✕</button></div>}
        {!sb ? <p className="py-16 text-mute">{projects ? 'Διάλεξε ένα project από αριστερά.' : 'Φόρτωση…'}</p> : <>
          <div className="py-7">
            <input aria-label="Τίτλος βίντεο" className="w-full border-b border-transparent bg-transparent pb-1 font-serif text-4xl hover:border-line focus:border-olive focus:outline-none" value={sb.title} onChange={(e) => patch({ title: e.target.value })} />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="space-y-3">
                <div><label className="label" htmlFor="meta">Στοιχεία κάτω από τον τίτλο</label><input id="meta" className="field" value={sb.meta} onChange={(e) => patch({ meta: e.target.value })} /></div>
                <div className="flex items-center gap-3"><input id="accent" type="color" className="h-9 w-12 rounded-sm border border-line bg-field" value={sb.accentColor} onChange={(e) => edit((s) => (preset ? withAccent(s, preset, e.target.value) : s))} /><label htmlFor="accent" className="text-mute">Χρώμα έμφασης</label>
                  {preset && sb.accentColor !== preset.colors.accent && <button className="btn" onClick={() => edit((s) => withAccent(s, preset, preset.colors.accent))}>Του preset</button>}</div>
              </div>
              <div><label className="label" htmlFor="ing">Υλικά, ένα ανά γραμμή</label><ListField key={slug} id="ing" rows={4} value={sb.ingredients} onChange={(ingredients) => patch({ ingredients })} /></div>
            </div>
          </div>
          <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button className="btn py-2" disabled={!elevenReady || !pending.length || !!batch} onClick={generateAll}>{batch || 'Generate All Missing Audio'}</button>
            <span className="text-[13px] text-mute">{sb.scenes.filter((s) => s.audio).length}/{sb.scenes.filter((s) => s.narration.trim()).length} σκηνές με ήχο{stale > 0 && `, ${stale} με παλιά αφήγηση`}</span>
            {!elevenReady && <span className="text-[13px] text-mute">Συμπλήρωσε {[!eleven.key && 'ELEVENLABS_API_KEY', !eleven.voice && 'ELEVENLABS_VOICE_ID'].filter(Boolean).join(' και ')} στο studio-app/.env.local.</span>}
          </div>
          {sb.scenes.map((s, i) => <SceneCard key={s.id} scene={s} index={i} count={sb.scenes.length} asset={project?.assets[i]} ingredients={sb.ingredients} active={activeId === s.id} elevenReady={elevenReady} working={!!batch} preset={preset ?? undefined} a={actions(s, i)} />)}
          <div className="border-t border-line pt-7"><button className="btn w-full border-dashed py-4" disabled={!!batch} onClick={addLast}>+ Προσθήκη Νέας Σκηνής</button></div>
        </>}
      </main>

      <aside aria-label="Preview" className="border-line p-5 lg:overflow-y-auto lg:border-l">
        {sb && preset && project && <>
          <div className="mb-3 flex justify-between text-[13px] text-mute"><span className="tabular-nums">{sb.scenes.length} σκηνές, {seconds.toFixed(1).replace('.', ',')} δευτ.</span>
            <span role="status" className={status === 'failed' || status === 'conflict' ? 'text-brick' : ''}>{{ saved: 'Αποθηκεύτηκε', dirty: 'Αλλαγές…', saving: 'Αποθήκευση…', conflict: 'Σύγκρουση', failed: 'Δεν αποθηκεύτηκε' }[status]}</span></div>
          <div role="group" aria-label="Προβολή" className="mb-3 grid grid-cols-2">
            {VIEWS.map(([v, l]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`border py-1.5 text-[13px] first:rounded-l-sm last:rounded-r-sm last:border-l-0 ${view === v ? 'border-olive bg-olive font-semibold text-ink' : 'border-line hover:bg-panel'}`}>{l}</button>)}
          </div>
          <Preview key={`${slug}-${view}`} storyboard={viewed!} preset={preset} assets={project.assets} music={track} brand={brand} sfx={sfxMap} seek={seek} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button className="btn" disabled={!tl!.intro.enabled} title={tl!.intro.enabled ? '' : 'Ενεργοποίησε το Intro από την καρτέλα «Intro & Outro»'} onClick={() => previewAt('intro')}>Preview Intro</button>
            <button className="btn" disabled={!tl!.outro.enabled} title={tl!.outro.enabled ? '' : 'Ενεργοποίησε το Outro από την καρτέλα «Intro & Outro»'} onClick={() => previewAt('outro')}>Preview Outro</button>
          </div>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
            <div><label className="label" htmlFor="music">Μουσική</label>
              <select id="music" className="field" value={sb.music?.file ?? ''} onChange={(e) => patch({ music: e.target.value ? { file: e.target.value, volume: sb.music?.volume ?? 0.35 } : null })}>
                <option value="">Χωρίς μουσική</option>
                {music?.map((m) => <option key={m.file} value={m.file}>{m.file.replace(/\.mp3$/i, '')}</option>)}
                {sb.music && music && !track && <option value={sb.music.file}>{sb.music.file} (λείπει)</option>}
              </select></div>
            <div><label className="label" htmlFor="vol">Ένταση {sb.music ? `${Math.round(sb.music.volume * 100)}%` : ''}</label>
              <input id="vol" type="range" min={0} max={1} step={0.01} disabled={!sb.music} className="mt-2 w-full accent-olive disabled:opacity-40" value={sb.music?.volume ?? 0.35} onChange={(e) => sb.music && patch({ music: { ...sb.music, volume: Number(e.target.value) } })} /></div>
          </div>
          {sb.music && music && !track && <p role="alert" className="mt-2 text-[13px] text-brick">Το {sb.music.file} δεν υπάρχει στο public/music. Το render θα σταματήσει μέχρι να το βάλεις ή να διαλέξεις άλλο.</p>}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {rendering ? <button className="btn col-span-2 py-2" onClick={() => void api('/api/render', 'DELETE', { slug }).catch(fail)}>Ακύρωση render</button> : <>
              <button className="btn-main" disabled={!!batch} onClick={() => startRender('active')}>Render Active Format</button>
              <button className="btn py-2" disabled={!!batch} onClick={() => startRender('both')} title="16:9 και 9:16">Render Both</button></>}
          </div>
          {rendering && <div className="mt-3"><div className="h-1 bg-field"><div className="h-full bg-olive" style={{ width: `${Math.round((render.stage === 'bundle' ? 0.1 * render.progress : 0.1 + 0.9 * render.progress) * 100)}%` }} /></div><p role="status" className="mt-1.5 text-[13px] text-mute">{render.stage === 'bundle' ? 'Προετοιμασία…' : `Render ${render.label ?? ''} ${Math.round(render.progress * 100)}%`}</p></div>}
          {render.stage === 'cancelled' && <p className="mt-3 text-mute">Το render ακυρώθηκε.</p>}
          {render.stage === 'error' && <p role="alert" className="mt-3 whitespace-pre-wrap text-brick">Το render απέτυχε: {render.error}</p>}
          {!rendering && VIEWS.map(([v]) => project.finals[v] && <p key={v} className="mt-3 text-[13px]"><span className="text-mute">{v}</span> <a className="text-olive underline underline-offset-4" href={project.finals[v]!} target="_blank">άνοιξε το {finalName(v)}</a> <span className="text-mute">ή</span> <a className="text-olive underline underline-offset-4" href={project.finals[v]!} download={`${slug}-${v.replace(':', 'x')}.mp4`}>κατέβασέ το</a></p>)}
          <div className="mt-4">
            <button className="btn w-full py-2" disabled={!!packing} onClick={publish}>{packing ? 'Γράφει το Publish Pack…' : 'Generate Publish Pack'}</button>
            {(project.pack.markdown || project.pack.thumbnail) && <p className="mt-2 flex gap-4 text-[13px] text-olive">{([['publish-pack.md', project.pack.markdown], ['thumbnail.jpg', project.pack.thumbnail]] as const).map(([n, u]) => u && <a key={n} className="underline underline-offset-4" href={u} target="_blank">{n}</a>)}</p>}
          </div>
          {missingSfx.length > 0 && <p role="alert" className="mt-2 text-[13px] text-brick">Λείπει από το public/sfx: {missingSfx.join(', ')}. Το render θα σταματήσει μέχρι να το βάλεις ή να διαλέξεις άλλο.</p>}
          <div role="tablist" aria-label="Ρυθμίσεις" className="mt-5 grid grid-cols-3 border-b border-line">
            {([['subtitles', 'Υπότιτλοι'], ['steps', 'Step Style'], ['bumpers', 'Intro & Outro']] as const).map(([k, l]) => <button key={k} role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls="tab-panel" onClick={() => setTab(k)} className={`-mb-px border-b-2 py-2 font-semibold ${tab === k ? 'border-olive text-olive' : 'border-transparent text-mute hover:text-bone'}`}>{l}</button>)}
          </div>
          <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`} className="pt-4">
          {tab === 'bumpers' && brand && <BumperPanel key={slug} sb={sb} preset={preset} brand={brand} assets={project.assets} sfx={sfx} view={view} onChange={patch} onPreview={previewAt}
            onSave={async (intro, outro) => setBrand(await api<BrandProps>('/api/brand/bumpers', 'PUT', { intro, outro }))} />}
          {tab === 'steps' && <StepPanel key={slug} sb={sb} preset={preset} assets={project.assets} view={view} onChange={edit} onShow={(index) => { setActiveId(sb.scenes[index].id); setSeek((x) => ({ index, n: (x?.n ?? 0) + 1 })); }} />}
          {tab === 'subtitles' && <SubtitlePanel key={slug} sb={sb} preset={preset} presets={subs} onChange={(subtitleStyle) => patch({ subtitleStyle })}
            onSave={async (p) => { const own = slug, r = await api<{ presets: SubtitlePreset[]; id: string }>('/api/subtitle-presets', 'POST', p); setSubs(r.presets); if (slugRef.current === own) edit((s) => ({ ...s, subtitleStyle: applySubtitlePreset(r.presets.find((x) => x.id === r.id)!, s.accentColor) })); return r.id; }}
            onDelete={async (id) => setSubs((await api<{ presets: SubtitlePreset[] }>('/api/subtitle-presets', 'DELETE', { id })).presets)} />}
          </div>
          <div className="mt-4 space-y-1.5 text-[13px] text-mute">
            {missing > 0 && <p>Λείπουν {missing} εικόνες. Στη θέση τους μπαίνει χρώμα του preset.</p>}
          </div>
        </>}
      </aside>
      {modal === 'new' && <NewProject presets={presets} onClose={() => setModal(null)} onCreated={(r) => { setModal(null); setNotes({ slug: r.slug, items: r.notes }); void refreshList(); void open(r.slug); }} />}
      {modal === 'brand' && brand && <BrandSettings value={brand} onChange={setBrand} onClose={() => setModal(null)} />}
    </div>
  );
}
