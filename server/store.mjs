// Armazenamento do estado no servidor (Upstash Redis via REST). Para testes locais: STORE=memory.
const mem = new Map();
export function store(env) {
  if (env.STORE === 'memory') return { get: async k => mem.get(k) ?? null, set: async (k, v) => { mem.set(k, v); } };
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL, tok = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !tok) throw new Error('Configure o Upstash Redis (UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN).');
  const cmd = async a => {
    const r = await fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify(a) });
    if (!r.ok) throw new Error('Redis respondeu ' + r.status);
    return (await r.json()).result;
  };
  return { get: k => cmd(['GET', k]), set: (k, v) => cmd(['SET', k, v]) };
}
export const getJson = async (st, k, def) => { const v = await st.get(k); try { return v ? JSON.parse(v) : def; } catch (e) { return def; } };
export const setJson = (st, k, v) => st.set(k, JSON.stringify(v));
