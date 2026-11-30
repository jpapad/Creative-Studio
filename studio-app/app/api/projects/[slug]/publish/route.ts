import { route } from '@/lib/http';
import { generatePublishPack } from '@/lib/publish';
export const dynamic = 'force-dynamic';

export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => generatePublishPack((await params).slug, req.signal));
