import { readPast, readPieces, readSaved } from '@/lib/creator/store';
import { Library } from '../Library';

export const dynamic = 'force-dynamic';
export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const [{ show }, pieces, saved, past] = await Promise.all([searchParams, readPieces(), readSaved(), readPast()]);
  return <Library pieces={pieces} saved={saved} past={past} show={show} />;
}
