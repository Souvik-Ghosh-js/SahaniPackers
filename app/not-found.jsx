'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Unknown URLs go back to the role's home screen.
export default function NotFound() {
  const router = useRouter();
  useEffect(() => { router.replace('/'); }, [router]);
  return null;
}
