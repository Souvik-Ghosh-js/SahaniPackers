'use client';
import RolePage from '@/components/RolePage.jsx';
import { Reviews } from '@/views/Admin.jsx';

export default function Page() {
  return <RolePage views={{ owner: Reviews, ops: Reviews }} />;
}
