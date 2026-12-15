'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createSelectors } from './logic.js';
import { api, getToken, setToken, AuthError } from './api.js';
import { setNow } from './format.js';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [state, setState] = useState(null);      // { me, data, version }
  const [booting, setBooting] = useState(true); // resolved on the client after mount
  const [tick, setTick] = useState(0);
  const [modal, setModal] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [title, setTitle] = useState('');
  const clock = useRef({ skew: 0, offset: 0 });
  const ver = useRef({ v: null, u: null });

  const now = useCallback(() => Date.now() + clock.current.skew + clock.current.offset, []);
  useEffect(() => { setNow(now); }, [now]);

  const toast = useCallback((msg, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), tone === 'err' ? 5500 : 3500);
  }, []);

  const load = useCallback(async (force) => {
    if (!getToken()) { setState(null); setBooting(false); return; }
    try {
      const q = force ? '' : `?v=${ver.current.v ?? ''}&u=${ver.current.u ?? ''}`;
      const r = await api('/state' + q);
      clock.current = { skew: r.serverNow - Date.now(), offset: r.clockOffset || 0 };
      if (r.unchanged) { setTick(t => t + 1); return; }
      if (r.error) throw new Error(r.error);
      ver.current = { v: r.version, u: r.me.id };
      setState({ me: r.me, data: r.data, version: r.version });
    } catch (e) {
      if (e instanceof AuthError) { setToken(null); setState(null); ver.current = { v: null, u: null }; }
      else if (force) toast(e.message, 'err');
    } finally { setBooting(false); }
  }, [toast]);

  useEffect(() => { load(true); }, [load]);
  // live sync: picks up escalations + other users' actions; re-renders timers
  useEffect(() => {
    const a = setInterval(() => { if (getToken()) load(false); }, 4000);
    const b = setInterval(() => setTick(t => t + 1), 15000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [load]);

  const login = useCallback(async (kind, body) => {
    const r = await api('/login/' + kind, body);
    if (r.error) return r;
    setToken(r.token); ver.current = { v: null, u: null };
    await load(true);
    return r;
  }, [load]);
  const logout = useCallback(async () => {
    try { await api('/logout', {}); } catch { /* ignore */ }
    setToken(null); setState(null); setModal(null); ver.current = { v: null, u: null };
  }, []);

  // run a server action; refresh; toast
  const act = useCallback(async (name, args = {}, okMsg) => {
    try {
      const r = await api('/action/' + name, args);
      if (r.error) { toast(r.error, 'err'); return r; }
      await load(true);
      if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg);
      return r;
    } catch (e) {
      if (e instanceof AuthError) { setToken(null); setState(null); }
      toast(e.message, 'err'); return { error: e.message };
    }
  }, [load, toast]);
  const demo = useCallback(async (path, body, msg) => { const r = await api('/demo/' + path, body); if (r.error) toast(r.error, 'err'); else { await load(true); if (msg) toast(msg, 'info'); } return r; }, [load, toast]);

  const L = useMemo(() => state ? createSelectors({ d: state.data, now }) : null, [state, tick, now]); // eslint-disable-line
  const value = useMemo(() => ({
    me: state?.me || null, d: state?.data || null, L, now, tick, booting,
    act, demo, login, logout, toast, reload: () => load(true),
    modal, open: el => setModal(el), close: () => setModal(null),
    clockOffset: clock.current.offset, title, setTitle,
  }), [state, L, now, tick, booting, act, demo, login, logout, toast, load, modal, title]);

  return <Ctx.Provider value={value}>
    {children}
    {modal}
    <div className="toasts">{toasts.map(t => <div key={t.id} className={`toast toast-${t.tone}`}>{t.tone === 'err' ? <AlertCircle size={16} /> : t.tone === 'info' ? <Info size={16} /> : <CheckCircle2 size={16} />}<span>{t.msg}</span></div>)}</div>
  </Ctx.Provider>;
}

export function useTitle(t) {
  const { setTitle } = useStore();
  useEffect(() => { setTitle(t); document.title = `${t} — Sahani Packers & Movers`; }, [t, setTitle]);
}
