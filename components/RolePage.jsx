'use client';
import { Lock } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { Empty } from './ui.jsx';

export const Denied = () => <div className="card"><Empty icon={Lock}>You do not have access to this page.</Empty></div>;

// Renders the view registered for the signed-in user's role, or "no access".
export default function RolePage({ views }) {
  const { me } = useStore();
  const View = me && views[me.role];
  return View ? <View /> : <Denied />;
}
