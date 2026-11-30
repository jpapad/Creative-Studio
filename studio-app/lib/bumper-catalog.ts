/**
 * Ο κατάλογος των templates για intro και outro. Από εδώ βγαίνουν το schema, το panel, οι προτεινόμενες διάρκειες και τα πεδία.
 * Νέο template: μία εγγραφή εδώ και το component του στο INTRO_VIEWS (remotion/Intro.tsx) ή στο OUTRO_VIEWS (remotion/Outro.tsx). Αν λείπει κάποιο, το tsc το δείχνει.
 */
export const BUMPER_CATEGORIES = [
  { id: 'recipes', name: 'Συνταγές' },
  { id: 'social', name: 'Social 9:16' },
  { id: 'editorial', name: 'Editorial/Doc' },
] as const;
export type BumperCategory = (typeof BUMPER_CATEGORIES)[number]['id'];
export type OutroField = 'headline' | 'url' | 'handle' | 'qr';
type Base = { id: string; name: string; description: string; category: BumperCategory; recommendedDuration: number };
/** `overlay`: πάνω στη σκηνή 1, χωρίς δικό του χρόνο. `subtitle`: τι σημαίνει το πεδίο «Υπότιτλος» εδώ. `badges: false`: δεν δείχνει χρόνο και μερίδες. */
type IntroEntry = Base & { overlay?: boolean; badges?: false; subtitle?: { label: string; placeholder: string; help: string } };
/** `fields`: τι δείχνει. `headline`: το κείμενο όταν ο χρήστης δεν έχει αλλάξει το προεπιλεγμένο. */
type OutroEntry = Base & { fields: readonly OutroField[]; headline?: string };

export const INTRO_CATALOG = [
  { id: 'editorial-reveal', name: 'Editorial Reveal', description: 'Η πρώτη εικόνα καθαρίζει πίσω από serif τίτλο.', category: 'recipes', recommendedDuration: 2.5 },
  { id: 'paper-stamp', name: 'Paper Stamp', description: 'Χάρτινη κάρτα με τίτλο και στοιχεία.', category: 'recipes', recommendedDuration: 2.5 },
  { id: 'lower-third', name: 'Lower Third', description: 'Ταινία τίτλου πάνω στην 1η σκηνή, χωρίς καθυστέρηση.', category: 'social', recommendedDuration: 3, overlay: true },
  { id: 'ingredient-teaser', name: 'Ingredient Flash', description: 'Τα βασικά υλικά στη σειρά και αμέσως ο τίτλος.', category: 'social', recommendedDuration: 3, subtitle: { label: 'Υλικά ή highlights', placeholder: 'Ντομάτα • Ξινομυζήθρα • Ρίγανη', help: 'Χώρισέ τα με «•», έως 4. Κενό: τα πρώτα υλικά του project. Χωρίς «•», το κείμενο μπαίνει κάτω από τον τίτλο.' } },
  { id: 'fullscreen-opener', name: 'Fullscreen Opener', description: 'Καθαρό άνοιγμα με logo και τίτλο.', category: 'editorial', recommendedDuration: 2.5 },
  { id: 'story-quote', name: 'Chef / Heritage Note', description: 'Σύντομη φράση ή προέλευση, με απαλό fade.', category: 'editorial', recommendedDuration: 4, badges: false, subtitle: { label: 'Φράση ή προέλευση', placeholder: 'Όπως τον έφτιαχνε η γιαγιά στην Κρήτη', help: 'Κενό: εμφανίζεται μόνο ο τίτλος.' } },
  { id: 'chapter-slate', name: 'Documentary Chapter', description: 'Κινηματογραφικό άνοιγμα με κεφάλαιο ή τόπο.', category: 'editorial', recommendedDuration: 3.5, badges: false, subtitle: { label: 'Κεφάλαιο ή τόπος', placeholder: 'Κεφάλαιο Α • Κρήτη', help: 'Κενό: το top badge της 1ης σκηνής, αν δεν είναι ΒΗΜΑ.' } },
] as const satisfies readonly IntroEntry[];

export const OUTRO_CATALOG = [
  { id: 'recipe-cta', name: 'Recipe CTA', description: 'Φωτογραφία πιάτου, διεύθυνση και QR code.', category: 'recipes', recommendedDuration: 4, fields: ['headline', 'url', 'handle', 'qr'] },
  { id: 'paper-stamp', name: 'Paper Stamp', description: 'Χάρτινη κάρτα κλεισίματος με QR code.', category: 'recipes', recommendedDuration: 4, fields: ['headline', 'url', 'handle', 'qr'] },
  { id: 'recap-save', name: 'Recap & Save', description: 'Χρόνος, μερίδες και υλικά, με προτροπή αποθήκευσης.', category: 'recipes', recommendedDuration: 5, fields: ['headline', 'url'], headline: 'Αποθήκευσέ το και δοκίμασέ το' },
  { id: 'social-follow', name: 'Social Follow', description: 'Instagram, TikTok, YouTube και το handle σου.', category: 'social', recommendedDuration: 3.5, fields: ['headline', 'url', 'handle'], headline: 'Ακολούθησέ μας' },
  { id: 'next-feature', name: 'More on Site', description: 'Προτροπή για την επόμενη συνταγή ή άρθρο στο site.', category: 'editorial', recommendedDuration: 4, fields: ['headline', 'url'], headline: 'Ανακάλυψε περισσότερα στο' },
  { id: 'clean-fade', name: 'Clean Fade', description: 'Ήρεμο σβήσιμο με logo και μία γραμμή.', category: 'editorial', recommendedDuration: 3, fields: ['headline', 'url', 'handle'] },
  { id: 'minimal-slate', name: 'Clean Brand Slate', description: 'Μόνο το logo και το domain.', category: 'editorial', recommendedDuration: 2.5, fields: ['url'] },
] as const satisfies readonly OutroEntry[];

export type IntroTemplate = (typeof INTRO_CATALOG)[number]['id'];
export type OutroTemplate = (typeof OUTRO_CATALOG)[number]['id'];
export const INTRO_TEMPLATES = INTRO_CATALOG.map((t) => t.id) as [IntroTemplate, ...IntroTemplate[]];
export const OUTRO_TEMPLATES = OUTRO_CATALOG.map((t) => t.id) as [OutroTemplate, ...OutroTemplate[]];
export const introMeta = (id: IntroTemplate): IntroEntry => INTRO_CATALOG.find((t) => t.id === id)!;
export const outroMeta = (id: OutroTemplate): OutroEntry => OUTRO_CATALOG.find((t) => t.id === id)!;
