export type RecipeMeta = { prepTime: string; cookTime: string; totalTime: string; recipeYield: string };
export type ImportedRecipe = {
  title: string; meta: RecipeMeta; ingredients: string[]; instructions: string[];
  rawText: string; heroImageUrl: string | null; url: string; source: 'json-ld' | 'html-fallback';
};

/** Όρια του /api/projects/generate. */
export const MAX_TITLE = 120, MAX_SOURCE = 40_000;

/** Κόβει σε τέλος γραμμής, ώστε να μη μένει μισή πρόταση. */
export function clip(s: string, max: number) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max), nl = cut.lastIndexOf('\n');
  return (nl > max / 2 ? cut.slice(0, nl) : cut).trimEnd();
}

/** Το κείμενο που μπαίνει στο textarea. Τρέχει και στον browser: χωρίς εξαρτήσεις. */
export function recipeToText(r: ImportedRecipe) {
  if (r.source === 'html-fallback') return clip(r.rawText, MAX_SOURCE);
  const meta = ([['Προετοιμασία', r.meta.prepTime], ['Μαγείρεμα', r.meta.cookTime], ['Συνολικός χρόνος', r.meta.totalTime], ['Μερίδες', r.meta.recipeYield]] as const).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const parts: string[] = [];
  if (meta.length) parts.push(`Χρόνοι / Μερίδες\n${meta.join('\n')}`);
  if (r.ingredients.length) parts.push(`Υλικά\n${r.ingredients.map((x) => `- ${x}`).join('\n')}`);
  if (r.instructions.length) parts.push(`Εκτέλεση\n${r.instructions.map((x, i) => `${i + 1}. ${x}`).join('\n')}`);
  // Ελλιπές schema: το κείμενο της σελίδας συμπληρώνει ό,τι λείπει.
  if ((!r.ingredients.length || !r.instructions.length) && r.rawText) parts.push(`Κείμενο σελίδας\n${r.rawText}`);
  return clip(parts.join('\n\n'), MAX_SOURCE);
}
