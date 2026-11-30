export const TEMPERATURES = ['hot', 'cold', 'none'] as const;
export type Temperature = (typeof TEMPERATURES)[number];
export const STEAM = 'subtle rising steam';

/** Ο ίδιος κανόνας στη δημιουργία storyboard και στο Regenerate Prompt. */
export const STEAM_RULE = `ΚΑΝΟΝΑΣ ΑΤΜΟΥ. Για κάθε σκηνή όρισε πρώτα το temperature και γράψε το prompt ανάλογα:
- hot: ζεστό μαγείρεμα (τηγάνι, κατσαρόλα, φούρνος, σχάρα) ή σερβίρισμα ζεστού φαγητού. Πρόσθεσε στην περιγραφή ακριβώς «${STEAM}».
- cold: κρύο πιάτο ή στάδιο σε θερμοκρασία δωματίου (ντάκος, σαλάτες, κρύα ορεκτικά, ωμά υλικά, παρουσίαση υλικών, πλύσιμο, κόψιμο, ανάμειξη), ακόμη κι αν το τελικό πιάτο είναι ζεστό. Απαγορεύεται κάθε αναφορά σε ατμό, καπνό ή αχνό. Ανάδειξε τη φρεσκάδα και την καθαρή υφή των υλικών, και τη γυαλάδα του ελαιολάδου μόνο όπου ο κανόνας υλικών επιτρέπει να φαίνεται ελαιόλαδο.
- none: η σκηνή δεν δείχνει φαγητό. Δεν ισχύει τίποτα από τα παραπάνω.
Κρίνε από το στάδιο της συγκεκριμένης σκηνής, όχι από τη συνταγή συνολικά.`;

// Όχι smoked, steamed, steamer: περιγράφουν υλικό ή σκεύος. Ούτε «smoky paprika».
const WORD = String.raw`(?:steam|smoke|vapou?r)`;
const VISIBLE = new RegExp(String.raw`\b${WORD}s?\b|\bsteaming\b`, 'i');
const ADJ = String.raw`(?:(?:a|an|the|of|soft|subtle|gentle|light|faint|thin|delicate|wispy|white|warm|hot|rising|curling|drifting|wisps?|plumes?|trails?|curls?|hints?|clouds?)\s+)*`;
const PHRASE = new RegExp(String.raw`\s*,?\s*(?:\b(?:with|and|as)\s+)?\b${ADJ}${WORD}s?\b(?:\s+(?:is|gently|softly|slowly|rising|rises|curling|curls|drifting|drifts|wafting|swirling|up|upward|upwards|above|into the air))*(?:\s+(?:from|off|over|around)\s+(?:(?:the|a|its|their)\s+)?\w+(?:\s+(?:bowl|plate|platter|dish|pan|pot))?)?`, 'gi');

/** Δικλίδα: ό,τι κι αν έγραψε το Claude, κρύα σκηνή χωρίς ατμό και ζεστή με ατμό. */
export function applySteam(subject: string, t: Temperature) {
  const s = subject.trim().replace(/[\s,.]+$/, '');
  if (t === 'hot') return VISIBLE.test(s) ? s : `${s}, ${STEAM}`;
  if (t === 'none' || !VISIBLE.test(s)) return s;
  return s.replace(PHRASE, '').replace(/\bsteaming(?:\s+hot)?\s+/gi, '').replace(/\s+,/g, ',').replace(/(,\s*)+/g, ', ').replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '');
}
