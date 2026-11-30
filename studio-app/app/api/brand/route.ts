import { ZodError } from 'zod';
import { readBrand, saveBrand } from '@/lib/brand-store';
import { route } from '@/lib/http';
import { UserError } from '@/lib/store';
export const dynamic = 'force-dynamic';
export const GET = route(async () => readBrand());
export const PUT = route(async (req) => saveBrand(await req.json()).catch((e) => { throw e instanceof ZodError ? new UserError(e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' · ')) : e; }));
