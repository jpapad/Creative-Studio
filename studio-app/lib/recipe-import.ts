import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import { clip, MAX_SOURCE, MAX_TITLE, type ImportedRecipe, type RecipeMeta } from './recipe-text.ts';
import { fetchPage } from './safe-fetch.ts';
import { UserError } from './store.ts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v]);
const line = (s: string) => s.replace(/[\s ​﻿]+/g, ' ').trim();
const NO_META: RecipeMeta = { prepTime: '', cookTime: '', totalTime: '', recipeYield: '' };

const BLOCK = /^(address|article|blockquote|dd|div|dl|dt|figcaption|figure|h[1-6]|header|hr|li|main|ol|p|pre|section|table|tr|ul)$/;
/** Κείμενο με αλλαγή γραμμής ανά block στοιχείο. */
function blockText(nodes: AnyNode[]): string {
  let out = '';
  const walk = (n: AnyNode) => {
    if (n.type === 'text') { out += n.data.replace(/\s+/g, ' '); return; }
    if (!('children' in n)) return;
    const name = n.type === 'tag' ? n.name : '';
    if (name === 'br') { out += '\n'; return; }
    const block = BLOCK.test(name);
    if (block) out += '\n';
    if (name === 'li') out += '- ';
    // <span>4</span><span>ντομάτες</span>: χωρίς κενό στο HTML, χωριστά στην οθόνη.
    if ((name === 'span' || name === 'a') && n.prev?.type === 'tag' && /\S$/.test(out)) out += ' ';
    if (name === 'td' || name === 'th') out += ' ';
    n.children.forEach(walk);
    if (block) out += '\n';
  };
  nodes.forEach(walk);
  return out;
}
const lines = (s: string) => s.split('\n').map(line).filter((x) => x && x !== '-');

/** Τιμή του JSON-LD σε γραμμές: αφαιρεί tags και αποκωδικοποιεί entities, ακόμη και διπλά. */
function textLines(v: unknown): string[] {
  if (typeof v === 'number') return [String(v)];
  if (typeof v !== 'string') return [];
  const html = v.replace(/&amp;(?=#?\w+;)/g, '&').replace(/&lt;(?=\/?[a-z])/gi, '<').replace(/\r\n?|\n/g, '<br>');
  return lines(blockText(cheerio.load(html, null, false).root().contents().toArray())).map((x) => x.replace(/^[-•]\s+/, ''));
}
/** Το WP Recipe Maker βγάζει «αλεύρι ((για όλες τις χρήσεις))» και «ζωμός (, ζεστός)». */
const ingredient = (s: string) => line(s.replace(/\(\((.*)\)\)/, '($1)').replace(/\s*\(\s*,\s*/g, ' ('));
const text = (v: unknown) => line(textLines(v).join(' '));

export function duration(v: unknown) {
  const s = text(list(v)[0]);
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:\d+(?:\.\d+)?S)?)?$/i.exec(s);
  if (!m) return /^P/.test(s) && /\d/.test(s) ? '' : s;
  const total = Math.round(+(m[1] ?? 0) * 1440 + +(m[2] ?? 0) * 60 + +(m[3] ?? 0));
  const h = Math.floor(total / 60), min = total % 60;
  return [h && `${h} ${h === 1 ? 'ώρα' : 'ώρες'}`, min && `${min} ${min === 1 ? 'λεπτό' : 'λεπτά'}`].filter(Boolean).join(' και ');
}

function steps(v: unknown): string[] {
  // Ο αριθμός πρέπει να ακολουθείται από κενό: το «1.5 κιλό» δεν είναι αρίθμηση.
  const flat = (x: unknown) => textLines(x).map((s) => s.replace(/^(?:\d{1,2}[.)]|(?:βήμα|step)\s*\d{1,2}\s*[:.)-])\s+/i, '')).filter(Boolean);
  return list(v).flatMap((x): string[] => {
    if (!isObj(x)) return flat(x);
    if (x.itemListElement) {
      const inner = steps(x.itemListElement), name = text(x.name).replace(/:$/, '');
      if (inner.length && name && list(x['@type']).some((t) => String(t).endsWith('HowToSection'))) inner[0] = `${name}: ${inner[0]}`;
      return inner;
    }
    if (isObj(x.item)) return steps(x.item);
    const t = flat(x.text ?? x.description);
    return t.length ? [line(t.join(' '))] : flat(x.name);
  });
}

function parseJson(raw: string): unknown {
  const s = raw.replace(/^\s*(?:<!--|\/\*\s*<!\[CDATA\[\s*\*\/|\/\/\s*<!\[CDATA\[|<!\[CDATA\[)/, '').replace(/(?:-->|\/\*\s*\]\]>\s*\*\/|\/\/\s*\]\]>|\]\]>)\s*$/, '').trim().replace(/;$/, '');
  try { return JSON.parse(s); } catch {}
  // Συχνό λάθος των plugins: πραγματικές αλλαγές γραμμής μέσα σε strings.
  try { return JSON.parse(s.replace(/[\u0000-\u001f]+/g, ' ')); } catch { return null; }
}

function imageUrl(v: unknown, ids: Map<string, Obj>, base: string, depth = 0): string | null {
  for (const x of list(v)) {
    if (typeof x === 'string' && x.trim()) {
      try { const u = new URL(x.trim(), base); if (/^https?:$/.test(u.protocol)) return u.href; } catch {}
    } else if (isObj(x) && depth < 4) {
      const ref = typeof x['@id'] === 'string' ? ids.get(x['@id']) : undefined;
      const found = imageUrl(x.url ?? x.contentUrl ?? (ref !== x ? ref : undefined), ids, base, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function fromJsonLd($: cheerio.CheerioAPI, base: string) {
  const ids = new Map<string, Obj>(), recipes: Obj[] = [];
  // Καλύπτει @graph, πίνακες και ένθετα (π.χ. mainEntity).
  const visit = (v: unknown, depth = 0) => {
    if (depth > 12) return;
    if (Array.isArray(v)) { v.forEach((x) => visit(x, depth + 1)); return; }
    if (!isObj(v)) return;
    if (typeof v['@id'] === 'string' && Object.keys(v).length > 1) ids.set(v['@id'], v);
    if (list(v['@type']).some((t) => /^(?:https?:\/\/schema\.org\/|schema:)?Recipe$/.test(String(t)))) recipes.push(v);
    Object.values(v).forEach((x) => visit(x, depth + 1));
  };
  $('script').each((_, el) => { if (/^application\/ld\+json\b/i.test(($(el).attr('type') ?? '').trim())) visit(parseJson($(el).text())); });
  // Οι «σχετικές συνταγές» έχουν συνήθως μόνο τίτλο: κερδίζει η πιο πλήρης.
  const all = recipes.map((r) => ({
    r, ingredients: list(r.recipeIngredient ?? r.ingredients).flatMap(textLines).map(ingredient), instructions: steps(r.recipeInstructions),
  })).filter((x) => x.ingredients.length || x.instructions.length);
  const score = (x: (typeof all)[number]) => +!!x.ingredients.length + +!!x.instructions.length;
  const best = all.reduce<(typeof all)[number] | null>((a, b) => (!a || score(b) > score(a) ? b : a), null);
  if (!best) return null;
  const { r, ingredients, instructions } = best;
  // Συχνά ["4", "4 μερίδες"]: κρατάμε το πιο περιγραφικό.
  const recipeYield = list(r.recipeYield ?? r.yield).map((y) => text(isObj(y) ? y.value : y)).reduce((a, b) => (b.length > a.length ? b : a), '');
  return {
    title: text(r.name), ingredients, instructions, heroImageUrl: imageUrl(r.image, ids, base),
    meta: { prepTime: duration(r.prepTime), cookTime: duration(r.cookTime), totalTime: duration(r.totalTime), recipeYield: recipeYield === '0' ? '' : recipeYield },
  };
}

const JUNK = 'script, style, noscript, template, svg, iframe, object, form, button, select, nav, footer, aside, dialog, [role="navigation"], [role="banner"], [role="contentinfo"], [role="complementary"], [hidden], [aria-hidden="true"], #comments, .comments, .comments-area, .skip-link, .screen-reader-text, .sharedaddy, .jp-relatedposts, .related-posts, .breadcrumbs, .breadcrumb';

function fromHtml($: cheerio.CheerioAPI, base: string) {
  const og = (p: string) => line($(`meta[property="${p}"], meta[name="${p}"]`).first().attr('content') ?? '');
  const h1 = [...$('article h1, main h1').toArray(), ...$('h1').toArray()].map((e) => line($(e).text())).find(Boolean);
  const title = h1 || og('og:title') || line($('title').first().text());
  const heroImageUrl = imageUrl(og('og:image') || og('twitter:image'), new Map(), base);
  $(JUNK).remove();
  $('header').filter((_, e) => !$(e).closest('article, main').length).remove();
  // Λίστες που είναι σχεδόν μόνο σύνδεσμοι είναι μενού, όχι υλικά.
  $('ul, ol').filter((_, e) => { const a = $(e).find('a'); return a.length >= 5 && line(a.text()).length > 0.85 * line($(e).text()).length; }).remove();
  const len = (e: AnyNode) => line($(e).text()).length;
  let root: AnyNode | undefined;
  for (const sel of ['[itemprop="articleBody"]', '.entry-content, .post-content, .article-content, .article-body', 'article', 'main, [role="main"]', 'body']) {
    // Σελίδες με πολλά article (σχετικά άρθρα): το μεγαλύτερο είναι το κύριο.
    const best = $(sel).toArray().reduce<AnyNode | undefined>((a, b) => (!a || len(b) > len(a) ? b : a), undefined);
    if (best && len(best) >= 250) { root = best; break; }
  }
  root ??= $('body').get(0);
  const out = lines(root ? blockText([root]) : '').filter((x, i, a) => x !== a[i - 1] && !(i === 0 && x === title));
  return { title, heroImageUrl, rawText: clip(out.join('\n'), MAX_SOURCE) };
}

/** Έγκυρο UTF-8 είναι UTF-8, ό,τι κι αν δηλώνει η σελίδα. Αλλιώς ανίχνευση για παλιές κωδικοποιήσεις (windows-1253, iso-8859-7). */
function loadHtml(html: Buffer, charset?: string) {
  let s: string;
  try { s = new TextDecoder('utf-8', { fatal: true }).decode(html); } catch { return cheerio.loadBuffer(html, { encoding: { transportLayerEncodingLabel: charset } }); }
  return cheerio.load(s);
}

export function parseRecipe(html: Buffer, url: string, charset?: string): ImportedRecipe {
  const $ = loadHtml(html, charset);
  let base = url;
  try { base = new URL($('base[href]').attr('href') ?? '', url).href; } catch {}
  const ld = fromJsonLd($, base); // πριν το fromHtml, που αφαιρεί τα scripts
  const page = fromHtml($, base);
  const title = clip(ld?.title || page.title, MAX_TITLE);
  if (ld) return { title, meta: ld.meta, ingredients: ld.ingredients, instructions: ld.instructions, rawText: page.rawText, heroImageUrl: ld.heroImageUrl ?? page.heroImageUrl, url, source: 'json-ld' };
  if (page.rawText.length < 100) throw new UserError('Δεν βρέθηκε κείμενο συνταγής στη σελίδα. Ίσως φορτώνει με JavaScript: επικόλλησε τη συνταγή χειροκίνητα.', 422);
  return { title, meta: { ...NO_META }, ingredients: [], instructions: [], rawText: page.rawText, heroImageUrl: page.heroImageUrl, url, source: 'html-fallback' };
}

export async function importRecipe(input: string, signal?: AbortSignal) {
  const { html, url, charset } = await fetchPage(input, signal);
  return parseRecipe(html, url, charset);
}
