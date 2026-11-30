// Placeholder εικόνες για το sample project (όχι Midjourney).
import path from 'node:path';
import sharp from 'sharp';
import { projectDir } from '../lib/store.ts';
const dots = (n: number, cx: number, cy: number, r: number, fill: string, s = 13) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, d = Math.sqrt(i / n) * r; return `<circle cx="${cx + Math.cos(a) * d}" cy="${cy + Math.sin(a) * d}" r="${s}" fill="${fill}"/>`; }).join('');
const bowl = (x: number, y: number, r: number, fill: string) => `<circle cx="${x + 18}" cy="${y + 26}" r="${r}" fill="#000" opacity=".16"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ece3d3"/><circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="#d3c5ad"/><circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="${fill}"/>`;
const rings = (x: number, y: number, n: number, r: number) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, d = Math.sqrt(i / n) * r; return `<path d="M${x + Math.cos(a) * d - 40} ${y + Math.sin(a) * d}q40 -54 80 0" fill="none" stroke="${['#8a4b1d', '#a9642a', '#c98642'][i % 3]}" stroke-width="13" stroke-linecap="round" transform="rotate(${i * 47} ${x + Math.cos(a) * d} ${y + Math.sin(a) * d})"/>`; }).join('');
const leaf = (x: number, y: number, rot: number) => `<path d="M0 0C50 -60 150 -60 210 0C150 60 50 60 0 0Z" fill="#66713f" transform="translate(${x} ${y}) rotate(${rot})"/>`;
const onion = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="105" fill="#b5673f"/><circle cx="${x - 14}" cy="${y - 14}" r="78" fill="#c98058"/><circle cx="${x - 24}" cy="${y - 26}" r="44" fill="#dba07c"/>`;
const lemon = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="112" ry="84" fill="#e6b93a" transform="rotate(-24 ${x} ${y})"/>`;
const pot = `<rect x="440" y="440" width="1040" height="80" rx="40" fill="#34434b"/>` + bowl(960, 480, 390, '#dcae47').replace('#ece3d3', '#4d626c').replace('#d3c5ad', '#34434b');
const puree = '<path d="M760 470c80 -130 320 -150 400 -10" fill="none" stroke="#f0cc6c" stroke-width="40" stroke-linecap="round"/>';
const scenes: [string, string][] = [
  ['#b99f7c', bowl(960, 440, 360, '#e2b650') + puree + rings(960, 440, 26, 130)],
  ['#c7b08d', bowl(430, 360, 230, '#c99a3c') + dots(220, 430, 360, 170, '#e6bd58', 11) + onion(790, 260) + onion(700, 620) + lemon(330, 740) + leaf(560, 830, -20)],
  ['#8fa3a3', bowl(960, 470, 380, '#8e9ea0') + dots(420, 960, 470, 250, '#e3b852', 13) + '<rect x="915" y="0" width="90" height="450" fill="#d9ecef" opacity=".75"/>'],
  ['#76675a', pot + dots(260, 960, 480, 260, '#e8c264', 14) + onion(1090, 420) + leaf(760, 560, -30)],
  ['#4c433c', '<rect x="1260" y="430" width="620" height="90" rx="45" fill="#191715"/>' + bowl(960, 480, 390, '#3a2c22').replace('#ece3d3', '#191715').replace('#d3c5ad', '#272320') + rings(960, 480, 90, 270)],
  ['#b08f68', bowl(900, 460, 360, '#e2b650') + puree + rings(900, 460, 24, 120) + dots(14, 900, 460, 210, '#5f6b36', 15) + '<rect x="1120" y="200" width="520" height="52" rx="26" fill="#7a4d2a" transform="rotate(28 1120 200)"/>'],
  ['#a98d6b', '<rect x="1180" y="90" width="620" height="760" fill="#e5dccb" transform="rotate(7 1490 470)"/>' + bowl(700, 500, 320, '#e2b650') + rings(700, 500, 22, 110) + '<ellipse cx="1440" cy="460" rx="230" ry="130" fill="#a8672f" transform="rotate(-18 1440 460)"/><ellipse cx="1430" cy="445" rx="180" ry="90" fill="#c88c50" transform="rotate(-18 1430 445)"/>'],
];
for (const [i, [bg, art]] of scenes.entries()) {
  const planks = [0, 1, 2, 3, 4].map((k) => `<rect y="${k * 216}" width="1920" height="3" fill="#000" opacity=".12"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><rect width="1920" height="1080" fill="${bg}"/>${planks}${art}</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join(projectDir('fava-santorinis'), 'images', `0${i + 1}.png`));
}
