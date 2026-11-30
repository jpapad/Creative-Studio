import '@fontsource-variable/noto-serif-display/index.css';
import '@fontsource-variable/commissioner/index.css';
import '@fontsource-variable/alegreya/index.css';
import '@fontsource-variable/manrope/index.css';
import '@fontsource-variable/comfortaa/index.css';
import '@fontsource-variable/literata/index.css';
import '@fontsource-variable/sofia-sans-extra-condensed/index.css';
import '@fontsource/gfs-didot/greek.css';
import '@fontsource/gfs-didot/latin.css';
import '@fontsource/mansalva/greek.css';
import '@fontsource/mansalva/latin.css';

const SAMPLE = 'Αάώξ ςΰ Abc 0123 ·';
/** Φορτώνει μόνο τα fonts του preset, ελληνικά και λατινικά subsets. */
export const loadFonts = (families: string[], weights: number[]) =>
  Promise.all(families.flatMap((f) => weights.map((w) => document.fonts.load(`${w} 40px "${f}"`, SAMPLE))));
