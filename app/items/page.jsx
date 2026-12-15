'use client';
import RolePage from '@/components/RolePage.jsx';
import { CustItems } from '@/views/Customer.jsx';

export default function Page() {
  return <RolePage views={{ customer: CustItems }} />;
}
