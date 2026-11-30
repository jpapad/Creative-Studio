import dns from 'node:dns';
import net from 'node:net';
import { Agent, fetch } from 'undici';
import { UserError } from './store.ts';

const TIMEOUT = 20_000, MAX_BYTES = 6 * 1024 * 1024, MAX_REDIRECTS = 5;
const HEADERS = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36',
  accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
  'accept-language': 'el,en;q=0.7',
};

const blocked = new net.BlockList();
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) blocked.addSubnet(ip, bits, 'ipv4');
/** IPv6: μόνο το δημόσιο 2000::/3, εκτός από 6to4 και Teredo που κρύβουν IPv4. */
const global6 = new net.BlockList(); global6.addSubnet('2000::', 3, 'ipv6');
const tunnel6 = new net.BlockList(); tunnel6.addSubnet('2002::', 16, 'ipv6'); tunnel6.addSubnet('2001::', 32, 'ipv6');

export function isPublicIp(ip: string) {
  if (net.isIPv4(ip)) return !blocked.check(ip, 'ipv4');
  return net.isIPv6(ip) && global6.check(ip, 'ipv6') && !tunnel6.check(ip, 'ipv6');
}

class PrivateAddress extends Error {}
// Ο έλεγχος γίνεται στην ίδια την επίλυση DNS της σύνδεσης, άρα δεν παρακάμπτεται με DNS rebinding.
const agent = new Agent({
  connect: {
    lookup: (host, opts, cb) => dns.lookup(host, { ...opts, all: true }, (err, list) => {
      if (err) return cb(err, '', 0);
      const ok = list.filter((a) => isPublicIp(a.address));
      if (!ok.length) return cb(new PrivateAddress(), '', 0);
      if (opts.all) (cb as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, ok);
      else cb(null, ok[0].address, ok[0].family);
    }),
  },
});

export function parseUrl(input: string) {
  const s = input.trim();
  let u: URL;
  try { u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(s) ? s : `https://${s}`); } catch { throw new UserError('Το URL δεν είναι έγκυρο', 400); }
  if (!/^https?:$/.test(u.protocol)) throw new UserError('Δεκτά είναι μόνο URL http ή https', 400);
  if (u.username || u.password) throw new UserError('Το URL δεν πρέπει να περιέχει κωδικούς', 400);
  const host = u.hostname.replace(/^\[|\]$/g, '');
  // Το lookup δεν καλείται για σκέτες IP.
  if (net.isIP(host) ? !isPublicIp(host) : !host.includes('.')) throw new UserError('Το URL πρέπει να είναι δημόσια σελίδα', 400);
  return u;
}

export async function fetchPage(input: string, clientSignal?: AbortSignal) {
  const timeout = AbortSignal.timeout(TIMEOUT);
  const signal = clientSignal ? AbortSignal.any([timeout, clientSignal]) : timeout;
  let url = parseUrl(input);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetch(url, { headers: HEADERS, redirect: 'manual', signal, dispatcher: agent });
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        await res.body?.cancel();
        url = parseUrl(new URL(loc, url).href);
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel();
        if (res.status === 404 || res.status === 410) throw new UserError('Η σελίδα δεν βρέθηκε (404). Έλεγξε το URL.', 422);
        if ([401, 403, 429].includes(res.status)) throw new UserError(`Το site δεν επιτρέπει αυτόματη ανάγνωση (${res.status}). Επικόλλησε τη συνταγή χειροκίνητα.`, 422);
        throw new UserError(`Το site απάντησε με σφάλμα ${res.status}`, 502);
      }
      const type = res.headers.get('content-type') ?? '';
      if (type && !/html|xml/i.test(type)) { await res.body?.cancel(); throw new UserError('Το URL δεν οδηγεί σε ιστοσελίδα', 422); }
      const chunks: Uint8Array[] = [];
      let size = 0;
      if (res.body) for await (const c of res.body as AsyncIterable<Uint8Array>) {
        if ((size += c.length) > MAX_BYTES) throw new UserError('Η σελίδα είναι πολύ μεγάλη', 422);
        chunks.push(c);
      }
      return { html: Buffer.concat(chunks), url: url.href, charset: /charset=["']?([\w-]+)/i.exec(type)?.[1] };
    }
    throw new UserError('Η σελίδα κάνει πάρα πολλές ανακατευθύνσεις', 422);
  } catch (e) {
    if (e instanceof UserError) throw e;
    if (timeout.aborted) throw new UserError(`Το site δεν απάντησε μέσα σε ${TIMEOUT / 1000} δευτερόλεπτα`, 504);
    const cause = (e as Error).cause as (Error & { code?: string }) | undefined;
    if (cause instanceof PrivateAddress) throw new UserError('Το URL πρέπει να είναι δημόσια σελίδα', 400);
    if (cause?.code === 'ENOTFOUND') throw new UserError('Δεν βρέθηκε site σε αυτή τη διεύθυνση', 422);
    throw new UserError('Δεν ήταν δυνατή η σύνδεση με το site', 502);
  }
}
