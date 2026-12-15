'use client';
import RolePage from '@/components/RolePage.jsx';
import { Search } from '@/views/Admin.jsx';

export default function Page() {
  return <RolePage views={{ owner: Search, ops: Search, sup: Search }} />;
}
