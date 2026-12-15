'use client';
import RolePage from '@/components/RolePage.jsx';
import { Pings } from '@/views/Accountability.jsx';

export default function Page() {
  return <RolePage views={{ owner: Pings, ops: Pings, sup: Pings, crew: Pings }} />;
}
