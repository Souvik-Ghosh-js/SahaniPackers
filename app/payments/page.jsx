'use client';
import RolePage from '@/components/RolePage.jsx';
import { Payments } from '@/views/Admin.jsx';
import { CustPayments } from '@/views/Customer.jsx';

export default function Page() {
  return <RolePage views={{ owner: Payments, ops: Payments, customer: CustPayments }} />;
}
