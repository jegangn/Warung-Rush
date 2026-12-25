// The online save: one row per save code. Runs on Vercel (api/save.js) with a Neon database behind it.
// The code travels in a header, not in the address, so it stays out of request logs.
// Any site may call it (the game on GitHub Pages does): the code is the only key, and no cookies are used.
import { CODE } from '../js/core/sync.js';

const MAX = 32000; // bytes; a finished game is about 3 KB
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, PUT, OPTIONS', 'access-control-allow-headers': 'content-type, x-save-code', 'access-control-max-age': '86400' };
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...CORS } });

/** `sql.query(text, params)` returns rows; pass null when no database is set up. */
export function makeHandler(sql) {
  let table;
  const ready = () => (table ??= sql.query(
    'create table if not exists saves (code text primary key, data jsonb not null, updated_at timestamptz not null default now())',
  ).catch((e) => { table = null; throw e; }));

  return async function handle(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (!sql) return json({ error: 'no database' }, 503);
    const code = request.headers.get('x-save-code');
    try {
      if (request.method === 'GET') {
        if (!code) return json({ online: true });
        if (!CODE.test(code)) return json({ error: 'bad code' }, 400);
        await ready();
        const rows = await sql.query('select data from saves where code = $1', [code]);
        return rows.length ? json({ save: rows[0].data }) : json({ error: 'not found' }, 404);
      }
      if (request.method === 'PUT') {
        if (!CODE.test(code ?? '')) return json({ error: 'bad code' }, 400);
        const text = await request.text();
        if (text.length > MAX) return json({ error: 'too big' }, 413);
        let save;
        try { save = JSON.parse(text).save; } catch { /* handled below */ }
        if (save?.v !== 1 || typeof save.medals !== 'object') return json({ error: 'bad save' }, 400);
        await ready();
        await sql.query(
          'insert into saves (code, data) values ($1, $2::jsonb) on conflict (code) do update set data = excluded.data, updated_at = now()',
          [code, JSON.stringify(save)],
        );
        return json({ ok: true });
      }
      return json({ error: 'method' }, 405);
    } catch (e) {
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  };
}
