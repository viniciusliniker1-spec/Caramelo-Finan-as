// Núcleo da sincronização com a Pluggy. Funciona em Node 18+ e em Cloudflare Workers (só usa fetch e Response).
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const cents = n => Math.round((Number(n) || 0) * 100);
const dayOf = iso => { const d = parseInt(String(iso || '').slice(8, 10), 10); return d >= 1 && d <= 31 ? d : 0; };
const safeEq = (a, b) => { a = String(a); b = String(b); let r = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return r === 0; };

export async function runSync(env, since) {
  const base = (env.PLUGGY_BASE || 'https://api.pluggy.ai').replace(/\/$/, '');
  const call = async (path, opt = {}) => {
    const r = await fetch(base + path, opt);
    if (!r.ok) throw new Error(`Pluggy respondeu ${r.status} em ${path.split('?')[0]}`);
    return r.json();
  };
  const auth = await call('/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId: env.PLUGGY_CLIENT_ID, clientSecret: env.PLUGGY_CLIENT_SECRET }) });
  const H = { 'X-API-KEY': auth.apiKey, accept: 'application/json' };
  const get = (p, q = {}) => call(p + '?' + new URLSearchParams(q), { headers: H });
  const ids = String(env.ITEM_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!ids.length) throw new Error('Defina ITEM_IDS com os ids das conexões (um por banco).');
  const to = new Date().toISOString().slice(0, 10);
  const from = since && /^\d{4}-\d{2}-\d{2}$/.test(since) ? since : new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const out = { accounts: [], transactions: [], investments: [], warnings: [], from, to };
  const one = async id => {
    const part = { accounts: [], transactions: [], investments: [] };
    try {
      const item = await get('/items/' + id), bank = item.connector?.name || 'Banco';
      const accs = (await get('/accounts', { itemId: id })).results || [];
      await Promise.all([
        ...accs.map(async a => {
          const card = a.type === 'CREDIT';
          part.accounts.push({ pid: a.id, kind: card ? 'card' : 'bank', name: `${bank} · ${a.name || (card ? 'Cartão' : 'Conta')}`, balance: cents(a.balance), creditLimit: cents(a.creditData?.creditLimit), closeDay: dayOf(a.creditData?.balanceCloseDate), dueDay: dayOf(a.creditData?.balanceDueDate) });
          for (let after = null, guard = 0; guard < 40; guard++) {
            const r = await get('/v2/transactions', after ? { accountId: a.id, dateFrom: from, dateTo: to, after } : { accountId: a.id, dateFrom: from, dateTo: to });
            for (const t of r.results || []) {
              if (t.status === 'PENDING') continue;
              const m = t.creditCardMetadata || {};
              part.transactions.push({ pid: t.id, acc: a.id, kind: card ? 'card' : 'bank', desc: t.description || 'Lançamento', amount: Math.abs(cents(t.amount)), dir: t.type === 'CREDIT' ? 'in' : 'out', date: String(t.date || '').slice(0, 10), pcat: t.category || '', inst: m.totalInstallments > 1 ? { n: m.installmentNumber || 1, total: m.totalInstallments } : null });
            }
            if (!r.next) break; after = r.next;
          }
        }),
        get('/investments', { itemId: id }).then(r => (r.results || []).forEach(i => part.investments.push({ pid: i.id, name: `${bank} · ${i.name || i.type || 'Investimento'}`, amount: cents(i.balance), put: cents(i.amount ?? i.balance) }))).catch(() => {}),
      ]);
    } catch (e) { out.warnings.push(`${id.slice(0, 8)}…: ${e.message}`); }
    return part;
  };
  for (const part of await Promise.all(ids.map(one))) { out.accounts.push(...part.accounts); out.transactions.push(...part.transactions); out.investments.push(...part.investments); }
  return out;
}

const enc = new TextEncoder();
async function sign(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
const COOKIE = 'caramelo_session', DAYS = 30;
const cookieOf = req => (req.headers.get('cookie') || '').split(/;\s*/).map(c => c.split('=')).find(c => c[0] === COOKIE)?.[1] || '';
const cfgError = env => (!env.APP_PASSWORD || String(env.APP_PASSWORD).length < 12 ? 'APP_PASSWORD ausente ou curta (use 12+ caracteres).' : !env.SESSION_SECRET || String(env.SESSION_SECRET).length < 32 ? 'SESSION_SECRET ausente ou curto (use 32+ caracteres aleatórios).' : !env.PLUGGY_CLIENT_ID || !env.PLUGGY_CLIENT_SECRET ? 'Configure PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET.' : '');
async function isLogged(req, env) {
  const [exp, sig] = cookieOf(req).split('.');
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  return safeEq(sig, await sign(env.SESSION_SECRET, exp));
}
export async function handleLogin(request, env) {
  const bad = cfgError(env); if (bad) return json({ error: bad }, 500);
  let body = {}; try { body = await request.json(); } catch (e) { /* corpo vazio */ }
  if (!safeEq(body.password || '', env.APP_PASSWORD)) { await new Promise(r => setTimeout(r, 900)); return json({ error: 'Senha incorreta.' }, 401); }
  const exp = String(Date.now() + DAYS * 864e5), https = new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  const res = json({ ok: true });
  res.headers.set('set-cookie', `${COOKIE}=${exp}.${await sign(env.SESSION_SECRET, exp)}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${DAYS * 86400}${https ? '; Secure' : ''}`);
  return res;
}
export function handleLogout() { const r = json({ ok: true }); r.headers.set('set-cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0`); return r; }
export async function handleSync(request, env) {
  const bad = cfgError(env); if (bad) return json({ error: bad }, 500);
  if (!(await isLogged(request, env))) return json({ error: 'Faça login.' }, 401);
  try { return json(await runSync(env, new URL(request.url).searchParams.get('since'))); }
  catch (e) { return json({ error: e.message }, 502); }
}
export async function route(request, env) {
  const p = new URL(request.url).pathname, m = request.method;
  if (p === '/api/login' && m === 'POST') return handleLogin(request, env);
  if (p === '/api/logout' && m === 'POST') return handleLogout();
  if (p === '/api/sync' && m === 'GET') return handleSync(request, env);
  return null;
}
