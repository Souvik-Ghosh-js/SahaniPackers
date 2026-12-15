'use client';
import RolePage from '@/components/RolePage.jsx';
import { Commitments } from '@/views/Accountability.jsx';

export default function Page() {
  return <RolePage views={{ owner: Commitments, ops: Commitments, sup: Commitments }} />;
}
