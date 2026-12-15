'use client';
import RolePage from '@/components/RolePage.jsx';
import { CustReview } from '@/views/Customer.jsx';

export default function Page() {
  return <RolePage views={{ customer: CustReview }} />;
}
