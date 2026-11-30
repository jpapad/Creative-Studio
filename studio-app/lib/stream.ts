import { createReadStream } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

/** Σερβίρει αρχείο με Range, ώστε audio/video να κάνουν seek. */
export function stream(req: Request, file: string, total: number) {
  const type = { '.png': 'image/png', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.md': 'text/plain; charset=utf-8' }[path.extname(file).toLowerCase()]!;
  const headers: Record<string, string> = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=31536000, immutable' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '');
  let start = 0, end = total - 1, status = 200;
  if (m && (m[1] || m[2])) {
    start = m[1] ? +m[1] : Math.max(0, total - +m[2]);
    if (m[1] && m[2]) end = Math.min(+m[2], end);
    if (start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${total}` } });
    status = 206;
    headers['content-range'] = `bytes ${start}-${end}/${total}`;
  }
  headers['content-length'] = String(end - start + 1);
  return new Response(Readable.toWeb(createReadStream(file, { start, end })) as unknown as ReadableStream, { status, headers });
}
