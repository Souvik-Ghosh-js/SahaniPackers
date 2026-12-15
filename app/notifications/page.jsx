'use client';
import RolePage from '@/components/RolePage.jsx';
import { Notifications } from '@/views/Admin.jsx';

export default function Page() {
  return <RolePage views={{ owner: Notifications, ops: Notifications, sup: Notifications, crew: Notifications, customer: Notifications }} />;
}
