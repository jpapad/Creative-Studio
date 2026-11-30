import { z } from 'zod';
import { introSchema, outroSchema } from './bumpers.ts';
import { stepSchema } from './step-presets.ts';

export const PRESET_IDS = ['recipe-editorial', 'folklore-heritage', 'paper-cut', 'travel-guide', 'product-ad', 'dark-documentary', 'clay-miniature'] as const;
export const MOTIONS = ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'pan-up', 'pan-down', 'drift', 'static'] as const;
export const ASPECTS = ['16:9', '9:16'] as const;
export const FPS = 30;
export const OBJECT_POSITIONS = ['center', 'left', 'right', 'top', 'bottom'] as const;
export const SUBTITLE_POSITIONS = ['bottom', 'center', 'top'] as const;
export const SUBTITLE_MODES = ['classic', 'box', 'karaoke', 'outline', 'neon'] as const;
export const SUBTITLE_ANIMATIONS = ['none', 'pop', 'fade'] as const;
export const SUBTITLE_SHADOWS = ['none', 'soft', 'strong', 'paper'] as const;
export const SUBTITLE_EFFECTS = ['none', 'marker', 'tint', 'keyword'] as const;
/** Μόνο γραμματοσειρές με ελληνικά που φορτώνει το render (remotion/fonts.ts). Η Georgia είναι του συστήματος. */
export const SUBTITLE_FONTS = ['Commissioner Variable', 'Manrope Variable', 'Comfortaa Variable', 'Sofia Sans Extra Condensed Variable', 'Alegreya Variable', 'Literata Variable', 'Noto Serif Display Variable', 'GFS Didot', 'Georgia', 'Mansalva'] as const;
/** Μέγεθος υποτίτλων, σε px του 16:9 (1920×1080). Στο 9:16 αναπροσαρμόζεται με την αναλογία του preset. */
export const SUBTITLE_SIZE = { min: 24, max: 96 } as const;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'χρώμα σε μορφή #rrggbb');

const word = z.object({ text: z.string(), start: z.number(), end: z.number() });
export const audioSchema = z.object({
  file: z.string().regex(/^(voiceover-)?\d{2}\.mp3$/),
  source: z.enum(['elevenlabs', 'upload']),
  durationInSeconds: z.number().positive(),
  /** Η αφήγηση από την οποία παράχθηκε, ώστε να φαίνεται αν είναι πια παλιά. */
  narration: z.string(),
  words: z.array(word).default([]),
});

export const sceneSchema = z.object({
  id: z.string().min(1),
  narration: z.string().default(''),
  /** Κείμενο υπότιτλων. Κενό = ίδιο με την αφήγηση. */
  subtitle: z.string().default(''),
  midjourneyPrompt: z.string().default(''),
  durationInSeconds: z.number().min(0.5).max(300),
  motion: z.enum(MOTIONS).default('zoom-in'),
  /** Ποιο μέρος της εικόνας μένει στο κάδρο όταν κόβεται. */
  objectPosition: z.enum(OBJECT_POSITIONS).default('center'),
  topBadge: z.string().nullable().default(null),
  /** Σύντομη ετικέτα δράσης για τα βήματα: «Σοτάρισμα», «Ψήσιμο». */
  stageTag: z.string().nullable().default(null),
  /** Κενό items = τα ingredients του project. */
  listCard: z.object({ title: z.string().default('Υλικά'), items: z.array(z.string()).default([]) }).nullable().default(null),
  endCard: z.object({ headline: z.string().default(''), subline: z.string().default(''), cta: z.string().default(''), /** Μπήκε αυτόματα από τον κανόνα του preset. */ auto: z.boolean().optional() }).nullable().default(null),
  audio: audioSchema.nullable().default(null),
});

const alphaColor = z.string().regex(/^(#[0-9a-fA-F]{6}|rgba\(\s*(\d{1,3}\s*,\s*){3}(0|1|0?\.\d+)\s*\))$/, 'χρώμα #rrggbb ή rgba(r,g,b,a)');
const auto = <T extends z.ZodType>(t: T) => t.nullable();
export const subtitleSchema = z.object({
  position: z.enum(SUBTITLE_POSITIONS), fontSize: z.number().min(SUBTITLE_SIZE.min).max(SUBTITLE_SIZE.max),
  styleMode: z.enum(SUBTITLE_MODES), textColor: hex, highlightColor: hex,
  /** Από ποιο subtitle preset ξεκίνησε. Οι τιμές ζουν εδώ: αν σβηστεί το preset, το project δεν αλλάζει. */
  presetId: z.string().nullable(),
  // null = όπως ορίζει το video preset.
  fontFamily: auto(z.enum(SUBTITLE_FONTS)), fontWeight: auto(z.number().int().min(100).max(900)), uppercase: auto(z.boolean()),
  backgroundColor: auto(alphaColor), strokeColor: auto(hex), borderRadius: auto(z.number().min(0).max(80)),
  animation: auto(z.enum(SUBTITLE_ANIMATIONS)), shadow: auto(z.enum(SUBTITLE_SHADOWS)), effect: auto(z.enum(SUBTITLE_EFFECTS)),
});

/** skill/subtitle-presets.json. highlightColor «accent» = το χρώμα έμφασης του κάθε project. */
export const subtitlePresetSchema = subtitleSchema.omit({ presetId: true, highlightColor: true }).extend({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,60}$/), name: z.string().trim().min(1).max(40), description: z.string().max(160).default(''), builtin: z.boolean().default(false),
  highlightColor: z.union([hex, z.literal('accent')]),
  backgroundColor: alphaColor.nullable().default(null), strokeColor: hex.nullable().default(null),
  shadow: auto(z.enum(SUBTITLE_SHADOWS)).default(null), effect: auto(z.enum(SUBTITLE_EFFECTS)).default('none'),
});

export const storyboardSchema = z.object({
  preset: z.enum(PRESET_IDS),
  aspectRatio: z.enum(ASPECTS),
  title: z.string(),
  meta: z.string().default(''),
  accentColor: hex,
  ingredients: z.array(z.string()).default([]),
  /** Αρχείο από το studio-app/public/music. volume: ένταση όταν δεν ακούγεται φωνή. */
  music: z.object({ file: z.string().min(1), volume: z.number().min(0).max(1).default(0.35) }).nullable().default(null),
  /** Ό,τι λείπει συμπληρώνεται από το preset (lib/subtitle.ts). */
  subtitleStyle: subtitleSchema.partial().optional(),
  /** Μόνο ό,τι διαφέρει από τα defaults του brand (lib/bumpers.ts). */
  introConfig: introSchema.partial().optional(),
  outroConfig: outroSchema.partial().optional(),
  /** Εμφάνιση των «ΒΗΜΑ 01» (lib/step-presets.ts). Αν λείπει, το badge του video preset. */
  stepStyle: stepSchema.partial().optional(),
  scenes: z.array(sceneSchema).min(1).max(99),
});

const pair = z.tuple([z.number(), z.number()]); // [16:9, 9:16]
export const presetSchema = z.object({
  id: z.enum(PRESET_IDS), label: z.string(), description: z.string(), defaultSubtitlePresetId: z.string().optional(), narrationTone: z.string(),
  midjourney: z.object({ styleSuffix: z.string() }),
  colors: z.object({ background: hex, text: hex, accent: hex, secondary: hex, card: hex, cardText: hex, scrim: hex }),
  fonts: z.object({ display: z.string(), body: z.string(), caption: z.string(), displayWeight: z.number() }),
  motion: z.object({ intensity: z.number(), sequence: z.array(z.enum(MOTIONS)).min(1), easing: z.enum(['linear', 'ease-out', 'ease-in-out']) }),
  transition: z.object({ type: z.enum(['fade', 'slide', 'dip', 'cut']), seconds: z.number() }),
  texture: z.object({ type: z.enum(['none', 'paper', 'film']), opacity: z.number(), vignette: z.number(), letterbox: z.boolean(), filter: z.string() }),
  card: z.object({
    variant: z.enum(['editorial', 'cardstock', 'parchment', 'magazine', 'feature', 'dossier', 'bubble']),
    radius: z.number(), tilt: z.number(), marker: z.enum(['diamond', 'checkbox', 'ornament', 'number', 'check', 'line', 'ball']),
    title: z.enum(['card', 'plain']), listTitle: z.string(),
  }),
  badge: z.object({ variant: z.enum(['hairline', 'cardstock', 'parchment', 'location', 'pill', 'chapter', 'bubble']), example: z.string() }),
  animation: z.enum(['soft', 'drop', 'slow', 'slide', 'snap', 'dread', 'bounce']),
  captions: z.object({
    mode: z.enum(['plain', 'marker', 'keyword', 'active', 'tint']), color: hex, highlight: hex, /** Χρώμα karaoke όπου το highlight είναι ίδιο με το κείμενο. */ karaoke: hex.optional(), background: hex.nullable(),
    shadow: z.enum(['none', 'soft', 'strong']), uppercase: z.boolean(), weight: z.number(), size: pair, bottom: pair, maxChars: pair,
  }),
  rules: z.object({ requireEndCard: z.boolean(), defaultCta: z.string() }),
  voice: z.record(z.string(), z.union([z.number(), z.boolean()])),
});

export type Storyboard = z.infer<typeof storyboardSchema>;
export type SubtitleStyle = z.infer<typeof subtitleSchema>;
export type SubtitlePreset = z.infer<typeof subtitlePresetSchema>;
export type ObjectPosition = (typeof OBJECT_POSITIONS)[number];
export type Scene = z.infer<typeof sceneSchema>;
export type SceneAudio = z.infer<typeof audioSchema>;
export type Preset = z.infer<typeof presetSchema>;
export type Motion = (typeof MOTIONS)[number];
export type Asset = { image: string | null; audio: string | null };
export type Project = { slug: string; rev: string; storyboard: Storyboard; assets: Asset[]; finals: Record<Aspect, string | null>; pack: { markdown: string | null; thumbnail: string | null } };
export type MusicTrack = { file: string; url: string; durationInSeconds: number };
export type Aspect = (typeof ASPECTS)[number];
export type ProjectSummary = { slug: string; title: string; preset: string; aspectRatio: string; scenes: number; images: number; hasVideo: boolean; error?: string };

export const finalName = (a: Aspect) => `final-${a.replace(':', 'x')}.mp4`;
export const pad = (n: number) => String(n).padStart(2, '0');
export const dims = (a: Storyboard['aspectRatio']) => (a === '16:9' ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 });
/** ceil: ποτέ δεν κόβεται η τελευταία συλλαβή του voiceover. */
export const sceneFrames = (s: Scene) => Math.max(1, Math.ceil(s.durationInSeconds * FPS - 1e-6));
export const totalFrames = (s: Storyboard) => s.scenes.reduce((n, x) => n + sceneFrames(x), 0);
export const sceneStart = (s: Storyboard, i: number) => s.scenes.slice(0, i).reduce((n, x) => n + sceneFrames(x), 0);
/** Ανάσα στο τέλος κάθε σκηνής με ήχο. */
export const BREATH = 0.4;
export const lockedDuration = (a: SceneAudio) => Math.min(300, Math.round((a.durationInSeconds + BREATH) * 1000) / 1000);
export const audioIsStale = (s: Scene) => s.audio?.source === 'elevenlabs' && s.audio.narration.trim() !== s.narration.trim();
