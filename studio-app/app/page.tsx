import { Studio } from '@/components/Studio';
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  return <Studio initialSlug={(await searchParams).project ?? null} />;
}
