'use client';
import RolePage from '@/components/RolePage.jsx';
import { MyPerformance } from '@/views/Dashboards.jsx';

export default function Page() {
  return <RolePage views={{ owner: MyPerformance, ops: MyPerformance, sup: MyPerformance, crew: MyPerformance }} />;
}
