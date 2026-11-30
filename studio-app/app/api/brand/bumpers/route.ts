import { saveBumpers } from '@/lib/brand-store';
import { route } from '@/lib/http';
export const dynamic = 'force-dynamic';
export const PUT = route(async (req) => saveBumpers(await req.json()));
