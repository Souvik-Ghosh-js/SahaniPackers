'use client';
import RolePage from '@/components/RolePage.jsx';
import { Dispatch } from '@/views/Jobs.jsx';

export default function Page() {
  return <RolePage views={{ owner: Dispatch, ops: Dispatch }} />;
}
