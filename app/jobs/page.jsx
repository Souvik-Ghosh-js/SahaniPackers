'use client';
import RolePage from '@/components/RolePage.jsx';
import { Jobs } from '@/views/Jobs.jsx';

export default function Page() {
  return <RolePage views={{ owner: Jobs, ops: Jobs, sup: Jobs, crew: Jobs }} />;
}
