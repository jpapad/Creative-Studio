import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import { introForBrand, introSchema, outroForBrand, outroSchema } from './bumpers.ts';
import { brandSchema, type Brand, type BrandProps } from './brand.ts';
import { atomicWrite, ROOT, UserError, withLock } from './store.ts';

const FILE = path.join(ROOT, 'brand.json');
export const LOGO = path.join(ROOT, 'brand', 'logo.png');

export async function readBrand(logoBase = '/api/brand/logo'): Promise<BrandProps> {
  const text = await fs.readFile(FILE, 'utf8').catch(() => '{}');
  let brand: Brand;
  try { brand = brandSchema.parse(JSON.parse(text)); } catch { throw new UserError('Το brand.json δεν είναι έγκυρο'); }
  const stat = await fs.stat(LOGO).catch(() => null);
  if (!stat) brand.logo = null;
  return { brand, logoUrl: brand.logo ? `${logoBase}?v=${Math.round(stat!.mtimeMs)}` : null };
}
const write = (b: Brand) => atomicWrite(FILE, JSON.stringify(b, null, 2) + '\n');

export const saveBrand = (input: unknown) => withLock('__brand', async () => {
  const next = brandSchema.parse(input);
  const disk = (await readBrand()).brand;
  // Τα intro/outro αλλάζουν μόνο από το saveBumpers: ένα ανοιχτό Brand Settings δεν τα γυρίζει πίσω.
  next.introConfig = disk.introConfig; next.outroConfig = disk.outroConfig;
  // Το logo αλλάζει μόνο με upload.
  next.logo = disk.logo;
  if (next.watermark.enabled && !next.logo) throw new UserError('Ανέβασε logo για να ενεργοποιηθεί το watermark');
  await write(next);
  return readBrand();
});

export const saveBumpers = (input: unknown) => withLock('__brand', async () => {
  const { intro, outro } = z.object({ intro: introSchema, outro: outroSchema }).parse(input);
  const { brand } = await readBrand();
  await write({ ...brand, introConfig: introForBrand(intro), outroConfig: outroForBrand(outro) });
  return readBrand();
});

/** PNG ή SVG → πάντα PNG: ένα SVG μπορεί να περιέχει script, ένα PNG όχι. */
export const saveLogo = (data: Buffer) => withLock('__brand', async () => {
  const bad = () => { throw new UserError('Δεκτά αρχεία: PNG ή SVG'); };
  const meta = await sharp(data).metadata().catch(bad);
  if (!['png', 'svg'].includes(meta.format ?? '') || !meta.width || !meta.height) return bad();
  const density = meta.format === 'svg' ? Math.max(72, Math.min(2400, (72 * 1200) / Math.max(meta.width, meta.height))) : undefined;
  const { data: png, info } = await sharp(data, { density }).resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).ensureAlpha().png().toBuffer({ resolveWithObject: true }).catch(bad);
  const raw = await sharp(png).raw().toBuffer();
  let sum = 0, weight = 0;
  for (let i = 0; i < raw.length; i += 4) { const a = raw[i + 3] / 255; sum += a * (0.2126 * raw[i] + 0.7152 * raw[i + 1] + 0.0722 * raw[i + 2]); weight += a; }
  if (weight < 1) throw new UserError('Το logo είναι εντελώς διάφανο');
  const { brand } = await readBrand();
  await fs.mkdir(path.dirname(LOGO), { recursive: true });
  await atomicWrite(LOGO, png);
  await write({ ...brand, logo: { file: 'logo.png', width: info.width, height: info.height, tone: sum / weight > 128 ? 'light' : 'dark' } });
  return readBrand();
});

export const removeLogo = () => withLock('__brand', async () => {
  const { brand } = await readBrand();
  await fs.rm(LOGO, { force: true });
  await write({ ...brand, logo: null, watermark: { ...brand.watermark, enabled: false } });
  return readBrand();
});
