'use client';
import RolePage from '@/components/RolePage.jsx';
import { Leads } from '@/views/Leads.jsx';

export default function Page() {
  return <RolePage views={{ owner: Leads, ops: Leads }} />;
}
