'use client';
import RolePage from '@/components/RolePage.jsx';
import { JobDetail } from '@/views/Jobs.jsx';

export default function Page() {
  return <RolePage views={{ owner: JobDetail, ops: JobDetail, sup: JobDetail, crew: JobDetail }} />;
}
