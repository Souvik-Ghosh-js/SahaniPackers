'use client';
import RolePage from '@/components/RolePage.jsx';
import { Reports } from '@/views/Admin.jsx';

export default function Page() {
  return <RolePage views={{ owner: Reports, ops: Reports }} />;
}
