'use client';
import RolePage from '@/components/RolePage.jsx';
import { CrewHome, OpsDash, OwnerDash, SupDash } from '@/views/Dashboards.jsx';
import { CustHome } from '@/views/Customer.jsx';

export default function Page() {
  return <RolePage views={{ owner: OwnerDash, ops: OpsDash, sup: SupDash, crew: CrewHome, customer: CustHome }} />;
}
