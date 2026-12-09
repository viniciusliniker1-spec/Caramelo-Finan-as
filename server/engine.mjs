// Roda o mesmo motor financeiro do app (app.js) no servidor, para o WhatsApp responder com os mesmos números.
import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
process.env.TZ = process.env.APP_TZ || 'America/Sao_Paulo';
const here = path.dirname(fileURLToPath(import.meta.url));
let src = null;
const SHIM = `
;globalThis.__E = {
  set(s) { S = Object.assign(DEF(), s); _cache = null; M = null; },
  get S() { return S; },
  analyze: () => { M = analyze(); return M; }, answer: q => { M = analyze(); return answer(q); },
  cardInvoice, curInv, nextInvoice, monthCalc, nowIdx, fmt, fmtR, parseMoney, resolveSeg, segOf, SEGS, nameSeg, merchKey, tips, fdate, pad, ymd, parseYmd, dateOf, mLong, MESL, sum,
};`;
export function makeEngine(state) {
  src ??= readFileSync(path.join(here, '..', 'app.js'), 'utf8');
  const ctx = vm.createContext({ console });
  vm.runInContext(src + SHIM, ctx, { filename: 'app.js' });
  const E = ctx.__E; E.set(state); return E;
}
