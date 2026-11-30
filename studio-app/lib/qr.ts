import qrcode from 'qrcode-generator';

/** Τοπικά, χωρίς εξωτερική υπηρεσία. Επιστρέφει ένα SVG path ανά module, ή null αν το URL είναι πολύ μεγάλο για να σκαναριστεί από βίντεο. */
export function qrPath(text: string): { d: string; size: number } | null {
  if (!text || text.length > 400) return null;
  try {
    // Μεγάλα URL: χαμηλότερη διόρθωση, ώστε τα modules να μένουν αρκετά μεγάλα.
    const qr = qrcode(0, text.length > 120 ? 'L' : 'M');
    qr.addData(text, 'Byte'); qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (!qr.isDark(y, x)) continue;
      let w = 1;
      while (x + w < n && qr.isDark(y, x + w)) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w;
    }
    return { d, size: n };
  } catch { return null; }
}
