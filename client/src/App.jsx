import { Navigate, Route, Routes } from 'react-router-dom';
import { useStore } from './lib/store.jsx';
import { Tooltip, Empty } from './components/ui.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import { OwnerDash, OpsDash, SupDash, CrewHome, MyPerformance } from './pages/Dashboards.jsx';
import { Jobs, JobDetail, Dispatch } from './pages/Jobs.jsx';
import { Tickets, Commitments, Pings } from './pages/Accountability.jsx';
import { Leads, LeadDetail } from './pages/Leads.jsx';
import { StaffPage, Fleet, Payments, Reviews, Reports, Settings, Search, Notifications } from './pages/Admin.jsx';
import { CustHome, CustItems, CustHelp, CustPayments, CustReview } from './pages/Customer.jsx';

export const Denied = () => <div className="card pad"><Empty icon="🔒">You do not have access to this page.</Empty></div>;

export default function App() {
  const { me, L, booting } = useStore();
  if (booting) return <div className="empty" style={{ paddingTop: 120 }}>Loading…</div>;
  if (!me || !L) return <><Login /><Tooltip /></>;
  const r = me.role, mgmt = r === 'owner' || r === 'ops';
  const routes = r === 'customer' ? <>
    <Route path="/" element={<CustHome />} />
    <Route path="/items" element={<CustItems />} />
    <Route path="/help" element={<CustHelp />} />
    <Route path="/payments" element={<CustPayments />} />
    <Route path="/review" element={<CustReview />} />
  </> : <>
    <Route path="/" element={r === 'owner' ? <OwnerDash /> : r === 'ops' ? <OpsDash /> : r === 'sup' ? <SupDash /> : <CrewHome />} />
    <Route path="/jobs" element={<Jobs />} />
    <Route path="/job/:id" element={<JobDetail />} />
    <Route path="/pings" element={<Pings />} />
    <Route path="/me" element={<MyPerformance />} />
    {r !== 'crew' && <Route path="/tickets" element={<Tickets />} />}
    {r !== 'crew' && <Route path="/commitments" element={<Commitments />} />}
    {r !== 'crew' && <Route path="/search" element={<Search />} />}
    {mgmt && <>
      <Route path="/dispatch" element={<Dispatch />} />
      <Route path="/leads" element={<Leads />} />
      <Route path="/lead/:id" element={<LeadDetail />} />
      <Route path="/staff" element={<StaffPage />} />
      <Route path="/fleet" element={<Fleet />} />
      <Route path="/payments" element={<Payments />} />
      <Route path="/reviews" element={<Reviews />} />
      <Route path="/reports" element={<Reports />} />
    </>}
    <Route path="/settings" element={r === 'owner' ? <Settings /> : <Denied />} />
  </>;
  return <Layout>
    <Routes>
      {routes}
      <Route path="/notifications" element={<Notifications />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <Tooltip />
  </Layout>;
}
