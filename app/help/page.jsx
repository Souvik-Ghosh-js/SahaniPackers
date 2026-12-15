'use client';
import RolePage from '@/components/RolePage.jsx';
import { CustHelp } from '@/views/Customer.jsx';

export default function Page() {
  return <RolePage views={{ customer: CustHelp }} />;
}
