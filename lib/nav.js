'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

// Read the query string and replace it (keeps scroll position), e.g. for tabs and filters.
export function useQuery() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const set = (obj, opts = {}) => {
    const q = new URLSearchParams(obj).toString();
    const url = path + (q ? '?' + q : '');
    (opts.replace ? router.replace : router.push)(url, { scroll: false });
  };
  return [sp, set];
}
