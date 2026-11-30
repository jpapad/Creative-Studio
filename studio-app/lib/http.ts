import { ZodError } from 'zod';
import { UserError } from './store.ts';

/** Μόνο από το ίδιο το μηχάνημα και την ίδια σελίδα: άλλα sites δεν πρέπει να ξοδεύουν ElevenLabs credits ή να γράφουν αρχεία. */
export function guard(req: Request) {
  const host = req.headers.get('host') ?? '';
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) throw new UserError('Μόνο τοπική πρόσβαση', 403);
  const origin = req.headers.get('origin');
  if (req.method !== 'GET' && origin && origin !== `http://${host}`) throw new UserError('Μη επιτρεπτό origin', 403);
  const site = req.headers.get('sec-fetch-site');
  if (site && !['same-origin', 'none'].includes(site)) throw new UserError('Μη επιτρεπτή προέλευση', 403);
}

type Handler<C> = (req: Request, ctx: C) => Promise<unknown>;
export const route = <C = unknown>(fn: Handler<C>) => async (req: Request, ctx: C) => {
  try {
    guard(req);
    const out = await fn(req, ctx);
    return out instanceof Response ? out : Response.json(out);
  } catch (e) {
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: e.status });
    if (e instanceof ZodError || e instanceof SyntaxError) return Response.json({ error: 'Μη έγκυρα δεδομένα' }, { status: 400 });
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
};
