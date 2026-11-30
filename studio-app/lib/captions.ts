import type { Scene } from './schema.ts';

export type Word = { text: string; start: number; end: number; key?: boolean };
export type Line = { words: Word[]; start: number; end: number };

/** Χρόνοι ανά λέξη: από ElevenLabs όπου υπάρχουν, αλλιώς κατανομή με βάση το μήκος. */
export function timedWords(s: Scene): Word[] {
  // *λέξη* στους υπότιτλους = λέξη-κλειδί. Οι αστερίσκοι δεν εμφανίζονται.
  let open = false;
  return rawWords(s).map((w) => {
    const starts = /^[«"(]*\*/.test(w.text), key = open || starts, stars = w.text.split('*').length - 1;
    if (stars % 2) open = !open;
    return { ...w, text: w.text.replaceAll('*', ''), key };
  }).filter((w) => w.text);
}

/** Η λέξη που τονίζεται: όσες σημείωσες με *…*, αλλιώς η μακρύτερη της γραμμής. */
export function keywordIndexes(line: Line): Set<number> {
  const marked = line.words.flatMap((w, i) => (w.key ? [i] : []));
  if (marked.length) return new Set(marked);
  const len = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, '').length;
  let best = -1;
  line.words.forEach((w, i) => { if (len(w.text) >= 5 && (best < 0 || len(w.text) > len(line.words[best].text))) best = i; });
  return new Set(best < 0 ? [] : [best]);
}

function rawWords(s: Scene): Word[] {
  const text = (s.subtitle.trim() || s.narration.trim());
  const tokens = text.split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const timed = s.audio?.words ?? [];
  if (timed.length === tokens.length) return tokens.map((t, i) => ({ text: t, start: timed[i].start, end: timed[i].end }));
  const total = s.audio?.durationInSeconds ?? s.durationInSeconds;
  const from = timed[0]?.start ?? Math.min(0.15, total * 0.05);
  const to = timed.at(-1)?.end ?? Math.max(from + 0.1, total - Math.min(0.25, total * 0.05));
  const weight = (t: string) => t.length + 1.5 + (/[.!;?·…]$/.test(t) ? 5 : /[,:]$/.test(t) ? 2.5 : 0);
  const sum = tokens.reduce((n, t) => n + weight(t), 0);
  let at = from;
  return tokens.map((t) => { const start = at; at += (weight(t) / sum) * (to - from); return { text: t, start, end: at }; });
}

export function captionLines(s: Scene, maxChars: number): Line[] {
  const lines: Line[] = [];
  const size = (ws: Word[]) => ws.reduce((n, w) => n + w.text.length + 1, -1);
  const push = (ws: Word[]) => { if (ws.length) lines.push({ words: ws, start: ws[0].start, end: ws.at(-1)!.end }); };
  // Κάθε πρόταση μοιράζεται σε ισομήκεις γραμμές, ώστε να μη μένει ορφανή λέξη στο τέλος.
  const flush = (sentence: Word[]) => {
    let rest = sentence;
    for (let n = Math.ceil(size(sentence) / maxChars); n > 1 && rest.length > 1; n--) {
      const goal = size(rest) / n;
      let best = 1, cost = Infinity;
      for (let k = 1; k < rest.length; k++) {
        const len = size(rest.slice(0, k));
        if (len > maxChars && k > 1) break;
        const c = Math.abs(len - goal) - (/[,·:]$/.test(rest[k - 1].text) ? maxChars * 0.12 : 0);
        if (c < cost) { cost = c; best = k; }
      }
      push(rest.slice(0, best));
      rest = rest.slice(best);
    }
    if (size(rest) > maxChars * 1.15 && rest.length > 1) flush(rest); else push(rest);
  };
  let cur: Word[] = [];
  for (const w of timedWords(s)) { cur.push(w); if (/[.!;?…]$/.test(w.text)) { flush(cur); cur = []; } }
  flush(cur);
  // Μικρά κενά γεφυρώνονται για να μη τρεμοπαίζουν οι υπότιτλοι.
  lines.forEach((l, i) => { const next = lines[i + 1]; l.end = next ? (next.start - l.end < 0.6 ? next.start : l.end + 0.25) : l.end + 0.4; });
  return lines;
}
