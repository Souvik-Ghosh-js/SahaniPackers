'use client';
import RolePage from '@/components/RolePage.jsx';
import { LeadDetail } from '@/views/Leads.jsx';

export default function Page() {
  return <RolePage views={{ owner: LeadDetail, ops: LeadDetail }} />;
}
