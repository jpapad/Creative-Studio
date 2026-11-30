import { route } from '@/lib/http';
import { listProjects } from '@/lib/store';
export const dynamic = 'force-dynamic';
export const GET = route(async () => listProjects());
