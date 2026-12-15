// Thin fetch wrapper around the Next.js API route (app/api/[...path])
const TOKEN_KEY = 'spm_token';
export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY));
export const setToken = t => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class AuthError extends Error {}

export async function api(path, body, method) {
  const res = await fetch('/api' + path, {
    method: method || (body !== undefined ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { data = { error: 'Server unreachable — is the app running? (npm run dev)' }; }
  if (res.status === 401 && !path.startsWith('/login')) throw new AuthError(data.error || 'Please log in');
  if (!res.ok && !data.error) data.error = `Request failed (${res.status})`;
  return data;
}
