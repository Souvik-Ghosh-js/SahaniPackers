'use client';
import RolePage from '@/components/RolePage.jsx';
import { Fleet } from '@/views/Admin.jsx';

export default function Page() {
  return <RolePage views={{ owner: Fleet, ops: Fleet }} />;
}
