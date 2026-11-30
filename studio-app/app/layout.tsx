import type { Metadata } from 'next';
import '../remotion/fonts';
import './globals.css';

export const metadata: Metadata = { title: 'Creative Studio', icons: { icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" fill="%23b9c46a"/><path d="M6 4l6 4-6 4z" fill="%23121311"/></svg>' } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="el"><body>{children}</body></html>;
}
