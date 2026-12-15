'use client';
import RolePage from '@/components/RolePage.jsx';
import { Settings } from '@/views/Admin.jsx';

export default function Page() {
  return <RolePage views={{ owner: Settings }} />;
}
