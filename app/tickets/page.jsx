'use client';
import RolePage from '@/components/RolePage.jsx';
import { Tickets } from '@/views/Accountability.jsx';

export default function Page() {
  return <RolePage views={{ owner: Tickets, ops: Tickets, sup: Tickets }} />;
}
