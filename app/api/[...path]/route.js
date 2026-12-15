import { handle } from '@/server/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function run(req, { params }) {
  const { path } = await params;
  let body = {};
  if (req.method === 'POST') { try { body = await req.json(); } catch { body = {}; } }
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { status, body: out } = handle({ method: req.method, path, query: req.nextUrl.searchParams, body, token });
  return Response.json(out, { status, headers: { 'Cache-Control': 'no-store' } });
}

export { run as GET, run as POST };
