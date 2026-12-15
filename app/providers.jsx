'use client';
import { Suspense } from 'react';
import { StoreProvider, useStore } from '@/lib/store.jsx';
import { Tooltip } from '@/components/ui.jsx';
import Layout from '@/components/Layout.jsx';
import Login from '@/views/Login.jsx';

const Loading = () => <div className="empty" style={{ paddingTop: 120 }}>Loading…</div>;

// Logged out: login screen on every URL. Logged in: the app shell around the routed page.
// Session state lives in localStorage, so the server always renders <Loading/>; the real UI mounts on the client.
function Shell({ children }) {
  const { me, L, booting } = useStore();
  if (booting) return <Loading />;
  if (!me || !L) return <><Login /><Tooltip /></>;
  return <Layout><Suspense fallback={<Loading />}>{children}</Suspense><Tooltip /></Layout>;
}

export default function Providers({ children }) {
  return <StoreProvider><Shell>{children}</Shell></StoreProvider>;
}
