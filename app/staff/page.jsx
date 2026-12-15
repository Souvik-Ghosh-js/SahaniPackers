'use client';
import RolePage from '@/components/RolePage.jsx';
import { StaffPage } from '@/views/Admin.jsx';

export default function Page() {
  return <RolePage views={{ owner: StaffPage, ops: StaffPage }} />;
}
