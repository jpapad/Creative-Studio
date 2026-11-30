import { z } from 'zod';
import { INTRO_TEMPLATES, OUTRO_TEMPLATES, outroMeta } from './bumper-catalog.ts';

export const BUMPER_SECONDS = { min: 1.5, max: 5 } as const;

const duration = z.number().min(BUMPER_SECONDS.min).max(BUMPER_SECONDS.max);
/** Όνομα αρχείου στο public/sfx, ή κενό για κανένα. */
const sfx = z.string().max(120).regex(/^([^/\\]+\.mp3)?$/i, 'αρχείο .mp3 από το public/sfx');
export const introSchema = z.object({
  enabled: z.boolean(), template: z.enum(INTRO_TEMPLATES), durationSeconds: duration,
  /** Κενό = ο τίτλος του project. */
  title: z.string().max(160), subtitle: z.string().max(160),
  /** Τα στοιχεία κάτω από τον τίτλο (χρόνος, μερίδες) ως badges. */
  showMetaBadges: z.boolean(), sfx,
});
export const outroSchema = z.object({
  enabled: z.boolean(), template: z.enum(OUTRO_TEMPLATES), durationSeconds: duration,
  headline: z.string().max(160), urlText: z.string().max(120),
  // Ελεύθερο κείμενο: ένα μισογραμμένο URL δεν μπλοκάρει το autosave. Ελέγχεται στο safeUrl.
  recipeUrl: z.string().max(2048), showQrCode: z.boolean(), socialHandle: z.string().max(60), sfx,
});
export type IntroConfig = z.infer<typeof introSchema>;
export type OutroConfig = z.infer<typeof outroSchema>;

export const INTRO_DEFAULTS: IntroConfig = { enabled: false, template: 'editorial-reveal', durationSeconds: 2.5, title: '', subtitle: '', showMetaBadges: true, sfx: '' };
export const OUTRO_DEFAULTS: OutroConfig = { enabled: false, template: 'recipe-cta', durationSeconds: 4, headline: 'Βρες ολόκληρη τη συνταγή στο', urlText: '', recipeUrl: '', showQrCode: true, socialHandle: '', sfx: '' };

/** Ό,τι αφορά μόνο ένα project και δεν γίνεται ποτέ default του brand. */
export const introForBrand = ({ title: _t, subtitle: _s, ...c }: IntroConfig): Partial<IntroConfig> => c;
export const outroForBrand = ({ recipeUrl: _r, ...c }: OutroConfig): Partial<OutroConfig> => c;

type Overrides = { introConfig?: Partial<IntroConfig>; outroConfig?: Partial<OutroConfig> };
const merge = <T extends object>(base: T, ...layers: (Partial<T> | undefined)[]): T =>
  layers.reduce<T>((a, l) => ({ ...a, ...Object.fromEntries(Object.entries(l ?? {}).filter(([, v]) => v !== undefined)) }), base);
/** defaults ← brand ← project */
export const resolveIntro = (sb: Overrides, brand?: Overrides | null) => merge(INTRO_DEFAULTS, brand?.introConfig, sb.introConfig);
export const resolveOutro = (sb: Overrides, brand?: Overrides | null) => merge(OUTRO_DEFAULTS, brand?.outroConfig, sb.outroConfig);

/** Μόνο http(s): αυτό μπαίνει στο QR. */
export function safeUrl(s: string): string | null {
  const t = s.trim();
  if (!t) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && !u.username ? u.href : null;
  } catch { return null; }
}
export const showUrl = (u: string) => u.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
/** Το κείμενο διεύθυνσης: ό,τι έγραψες, αλλιώς το domain της συνταγής. */
export const outroUrlText = (c: OutroConfig) => showUrl(c.urlText) || (safeUrl(c.recipeUrl) ? new URL(safeUrl(c.recipeUrl)!).hostname.replace(/^www\./, '') : '');
export const handleText = (h: string) => { const t = h.trim().replace(/^@+/, ''); return t ? `@${t}` : ''; };
/** «1 ώρα, 4 μερίδες» → δύο badges. Το «1,5 ώρα» μένει ενιαίο. */
export const metaBadges = (meta: string) => meta.split(/,\s+|\s*[·|•]\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 4);

/** «Κρήτη • 1950» → δύο κομμάτια. */
export const bullets = (s: string) => s.split('•').map((x) => x.trim()).filter(Boolean);
// Μόνο μονάδες που αναγνωρίζονται με βεβαιότητα. Ό,τι άλλο ακολουθεί τον αριθμό μένει, ώστε να μην αλλοιωθεί το υλικό.
const UNIT = '(?:γρ|γραμμάρια|kg|κιλά|κιλό|ml|lt|λίτρα|λίτρο|g|κ\\.\\s?[σγ]|κούπες|κούπα|(?:κουταλιές|κουταλιά|κουταλάκια|κουταλάκι)(?:\\s+(?:της\\s+σούπας|του\\s+γλυκού))?|φλιτζάνια|φλιτζάνι|φλ)';
const AMOUNT = new RegExp(`^(?:[\\d.,/½¼¾⅓⅔\\s–-]*[\\d½¼¾⅓⅔])\\s*(?:${UNIT}\\.?(?=\\s)\\s*)?`, 'iu');
/** «150 γρ. ξινομυζήθρα (ή φέτα)» → «ξινομυζήθρα». */
export function ingredientName(s: string) {
  const t = s.replace(/\s*\([^)]*\)/g, '').trim(), name = t.replace(AMOUNT, '').trim() || t;
  return name.charAt(0).toUpperCase() + name.slice(1);
}
/** Τι αναβοσβήνει στο Ingredient Flash: όσα έγραψες με «•», αλλιώς τα πρώτα υλικά. */
export const teaserItems = (subtitle: string, ingredients: string[]) => (subtitle.includes('•') ? bullets(subtitle) : ingredients.map(ingredientName).filter(Boolean)).slice(0, 4);
/** Η ένδειξη του Documentary Chapter. Τα «ΒΗΜΑ 01» δεν είναι κεφάλαια. */
export const chapterLabel = (subtitle: string, topBadge?: string | null) => bullets(subtitle.trim() || (topBadge && !/^\s*β[ηή]μα/iu.test(topBadge) ? topBadge : '')).slice(0, 3);
/** Το κείμενο του outro. Το έτοιμο «…τη συνταγή στο» προσαρμόζεται στο template και δεν μένει χωρίς συνέχεια. */
export function outroHeadline(c: OutroConfig) {
  const said = c.headline.trim(), t = outroMeta(c.template);
  if (said !== OUTRO_DEFAULTS.headline) return said;
  const text = t.headline ?? said;
  const follows = outroUrlText(c) || (t.fields.includes('handle') && c.template !== 'recipe-cta' && handleText(c.socialHandle));
  return follows ? text : text.replace(/ στο$/, '');
}
