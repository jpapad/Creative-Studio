import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { z } from 'zod';
import { route } from '@/lib/http';
import { ASPECTS } from '@/lib/schema';
import { APP, readProject, UserError } from '@/lib/store';
export const dynamic = 'force-dynamic';

type Job = { stage: string; progress: number; label?: string; error?: string; child?: ChildProcess };
const g = globalThis as unknown as { __renders?: Map<string, Job> };
const jobs = (g.__renders ??= new Map<string, Job>());
const active = (j?: Job) => !!j && ['bundle', 'render'].includes(j.stage);
const view = (j?: Job) => (j ? { stage: j.stage, progress: j.progress, label: j.label, error: j.error } : { stage: 'idle', progress: 0 });
const body = z.object({ slug: z.string() });
const start = body.extend({ mode: z.enum(['active', 'both']).default('active'), format: z.enum(ASPECTS).optional() });

export const GET = route(async (req) => view(jobs.get(new URL(req.url).searchParams.get('slug') ?? '')));

export const POST = route(async (req) => {
  const { slug, mode, format } = start.parse(await req.json());
  const { storyboard } = await readProject(slug);
  const which = mode === 'both' ? 'both' : format ?? storyboard.aspectRatio;
  if (active(jobs.get(slug))) throw new UserError('Τρέχει ήδη render για αυτό το project', 409);
  // Ξεχωριστή διεργασία: το HMR ή ένα crash του Chrome δεν ρίχνει τον server.
  const script = ['scripts', 'render.ts'].join(path.sep);
  const child = spawn(process.execPath, [path.join(/*turbopackIgnore: true*/ APP, script), slug, which], { cwd: APP, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NODE_ENV: 'production' } });
  const job: Job = { stage: 'bundle', progress: 0, child };
  jobs.set(slug, job);
  let buf = '', err = '';
  child.stdout!.on('data', (d) => {
    buf += d;
    const lines = buf.split('\n');
    buf = lines.pop()!;
    for (const l of lines) if (l.startsWith('@@')) Object.assign(job, JSON.parse(l.slice(2)));
  });
  child.stderr!.on('data', (d) => { err = (err + d).slice(-2000); });
  child.on('error', (e) => { job.stage = 'error'; job.error = e.message; });
  child.on('close', () => { if (active(job)) { job.stage = 'error'; job.error = err || 'Το render τερματίστηκε απρόσμενα'; } });
  return view(job);
});

export const DELETE = route(async (req) => {
  const { slug } = body.parse(await req.json());
  jobs.get(slug)?.child?.kill('SIGTERM');
  return view(jobs.get(slug));
});
