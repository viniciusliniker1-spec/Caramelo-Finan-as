'use strict';
/* ===== utils ===== */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const idxOf = d => d.getFullYear() * 12 + d.getMonth();
const dim = (y, m0) => new Date(y, m0 + 1, 0).getDate();
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const mLabel = i => MES[i % 12];
const mLong = i => MESL[i % 12];
const mYear = i => Math.floor(i / 12);
const dateOf = (i, day) => new Date(Math.floor(i / 12), i % 12, Math.min(day, dim(Math.floor(i / 12), i % 12)));
const brl0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmt = c => { c = Math.round(c); return (c % 100 === 0 ? brl0 : brl2).format(c / 100).replace(/ /g, ' '); };
const fmtR = c => fmt(Math.round(c / 100) * 100); // arredondado em reais
const parseMoney = v => {
  let s = String(v ?? '').replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : Math.round(n * 100);
};
const num2 = c => (c / 100).toFixed(2).replace('.', ',');
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
const sum = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fdate = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;

/* ===== categorias ===== */
const CATS = [
  { id: 'moradia', n: 'Moradia', e: '🏠', g: 'needs' }, { id: 'mercado', n: 'Mercado', e: '🛒', g: 'needs' },
  { id: 'transporte', n: 'Transporte', e: '🚌', g: 'needs' }, { id: 'saude', n: 'Saúde', e: '💊', g: 'needs' },
  { id: 'contas', n: 'Contas e serviços', e: '💡', g: 'needs' }, { id: 'educacao', n: 'Educação', e: '📚', g: 'needs' },
  { id: 'impostos', n: 'Impostos e taxas', e: '📄', g: 'needs' }, { id: 'dividas', n: 'Juros e dívidas', e: '⚠️', g: 'debt' },
  { id: 'delivery', n: 'Delivery e restaurantes', e: '🍔', g: 'wants' }, { id: 'lazer', n: 'Lazer e festas', e: '🎉', g: 'wants' },
  { id: 'assinaturas', n: 'Assinaturas', e: '📺', g: 'wants' }, { id: 'compras', n: 'Compras', e: '🛍️', g: 'wants' },
  { id: 'viagem', n: 'Viagens', e: '✈️', g: 'wants' }, { id: 'outros', n: 'Outros', e: '📦', g: 'wants' },
];
const CATS_IN = [{ id: 'salario', n: 'Salário', e: '💼' }, { id: 'extra', n: 'Renda extra', e: '💸' }, { id: 'rendimentos', n: 'Rendimentos', e: '📈' }, { id: 'outras_in', n: 'Outras entradas', e: '➕' }];
const CPAL = ['#5b7cf0', '#e0623f', '#14a397', '#c8a91f', '#c56aae', '#8c8c8c', '#7ac36a', '#e8a24a', '#4fb3d9', '#b36bf0'];
const catOf = id => CATS.find(c => c.id === id) || CATS_IN.find(c => c.id === id) || { id, n: 'Outros', e: '📦', g: 'wants' };
const catColor = id => { const i = CATS.findIndex(c => c.id === id); return CPAL[(i < 0 ? 5 : i) % CPAL.length]; };
const guessCat = d => {
  d = d.toLowerCase();
  const m = [[/ifood|rappi|restaur|lanche|pizza|burger|uber ?eats|padaria/, 'delivery'], [/netflix|spotify|prime|disney|hbo|youtube|globoplay|deezer|apple\.com|assinatura/, 'assinaturas'], [/mercado|supermerc|atacad|carrefour|assa[ií]|extra|hortifruti/, 'mercado'], [/uber|99|combust|posto|gasolina|metr[oô]|onibus|ônibus|estacion|pedagio/, 'transporte'], [/farm|drog|plano de sa|unimed|hospital|consulta|dentist/, 'saude'], [/aluguel|condom[ií]nio|iptu/, 'moradia'], [/luz|energia|enel|[aá]gua|sabesp|internet|vivo|claro|tim |telefone/, 'contas'], [/escola|faculdade|curso|mensalidade/, 'educacao'], [/ipva|imposto|taxa|multa/, 'impostos'], [/juros|iof|rotativo|cheque especial|encargo/, 'dividas'], [/bar |show|cinema|festa|ingresso|balada/, 'lazer'], [/shopping|amazon|shopee|magalu|mercado ?livre|loja|zara|renner/, 'compras']];
  for (const [r, c] of m) if (r.test(d)) return c;
  return 'outros';
};

/* ===== segmentos do estabelecimento ===== */
const SEGS = [
  { id: 'super', n: 'Supermercado', e: '🛒', cat: 'mercado' }, { id: 'rest', n: 'Restaurantes e bares', e: '🍽️', cat: 'delivery' },
  { id: 'deliv', n: 'Delivery', e: '🍔', cat: 'delivery' }, { id: 'transp', n: 'Transporte', e: '🚌', cat: 'transporte' },
  { id: 'comb', n: 'Combustível', e: '⛽', cat: 'transporte' }, { id: 'saude', n: 'Saúde e farmácia', e: '💊', cat: 'saude' },
  { id: 'compras', n: 'Compras', e: '🛍️', cat: 'compras' }, { id: 'vest', n: 'Vestuário', e: '👕', cat: 'compras' },
  { id: 'eletro', n: 'Eletrônicos', e: '📱', cat: 'compras' }, { id: 'casa', n: 'Casa e construção', e: '🏠', cat: 'moradia' },
  { id: 'assin', n: 'Assinaturas e streaming', e: '📺', cat: 'assinaturas' }, { id: 'viagem', n: 'Viagem', e: '✈️', cat: 'viagem' },
  { id: 'edu', n: 'Educação', e: '📚', cat: 'educacao' }, { id: 'lazer', n: 'Lazer', e: '🎉', cat: 'lazer' },
  { id: 'pet', n: 'Pet', e: '🐾', cat: 'outros' }, { id: 'serv', n: 'Serviços e contas', e: '💡', cat: 'contas' },
  { id: 'imp', n: 'Impostos e taxas', e: '📄', cat: 'impostos' }, { id: 'juros', n: 'Juros e encargos', e: '⚠️', cat: 'dividas' },
  { id: 'outros', n: 'Outros (revisar)', e: '📦', cat: 'outros' },
];
const segOf = id => SEGS.find(s => s.id === id) || SEGS[SEGS.length - 1];
const segFromCat = cat => (SEGS.find(s => s.cat === cat) || SEGS[SEGS.length - 1]).id;
const SEG_SRC = { user: 'escolhido por você', rule: 'pela sua regra', mcc: 'pelo código da maquininha', cnpj: 'pelo CNPJ', name: 'pelo nome', review: 'revisar' };
// MCC: códigos específicos primeiro, depois faixas
const MCC_LIST = [[[5411, 5422, 5441, 5451, 5462, 5499, 5300, 5309], 'super'], [[5812, 5811, 5814, 5813, 5921], 'rest'], [[4121, 4111, 4112, 4131, 4784, 4011, 7512, 7523, 7524, 4789, 4468], 'transp'], [[5541, 5542, 5983, 5172], 'comb'],
  [[5912, 5122, 5047, 5975, 5976, 4119], 'saude'], [[5200, 5211, 5231, 5251, 5261, 5712, 5713, 5714, 5718, 5719, 5722, 5021, 5039, 5072, 5074, 5198, 1520, 1711, 1731, 1740, 1750, 1761, 1771, 7623, 7641], 'casa'], [[5732, 5734, 5735, 5045, 5065, 4812, 5946, 7372, 5970], 'eletro'],
  [[4814, 4900, 4821, 4816, 7210, 7216, 7230, 7298, 7349, 6300, 7311, 7392, 7399, 8931, 7523, 6513], 'serv'], [[4899, 5815, 5816, 5817, 5818, 5968, 5969, 7829, 5735], 'assin'],
  [[7832, 7841, 7922, 7929, 7932, 7933, 7991, 7992, 7993, 7994, 7996, 7998, 7999, 7941, 7997, 7911, 5945, 5947, 5992], 'lazer'], [[4511, 4722, 4723, 4582, 7011, 7012, 4411, 3351, 4457, 4468], 'viagem'],
  [[8211, 8220, 8241, 8244, 8249, 8299, 8351, 5942, 5943], 'edu'], [[9399, 9311, 9222, 9211, 9223, 9402, 9405, 9211], 'imp'], [[742, 5995, 5996], 'pet'], [[5311, 5310, 5331, 5399, 5999, 5964, 5965, 5966, 5967, 5977, 5978, 5993, 5994, 5944, 5948, 5949, 5950, 5992, 5931, 5932, 5933], 'compras']];
const MCC_RANGES = [[5600, 5699, 'vest'], [8011, 8099, 'saude'], [3000, 3299, 'viagem'], [3351, 3441, 'viagem'], [3501, 3999, 'viagem'], [5200, 5299, 'casa']];
const mccSeg = m => { const n = parseInt(m, 10); if (!n) return null; for (const [l, s] of MCC_LIST) if (l.includes(n)) return s; for (const [a, b, s] of MCC_RANGES) if (n >= a && n <= b) return s; return null; };
// CNAE (7 dígitos): prefixo de 4, depois divisão de 2
const CNAE4 = { 4711: 'super', 4712: 'super', 4721: 'super', 4722: 'super', 4723: 'super', 4724: 'super', 4729: 'super', 4731: 'comb', 4732: 'comb', 4741: 'casa', 4742: 'casa', 4743: 'casa', 4744: 'casa', 4751: 'eletro', 4752: 'eletro', 4753: 'eletro', 4754: 'casa', 4755: 'casa', 4756: 'casa', 4757: 'casa', 4759: 'casa', 4761: 'edu', 4762: 'lazer', 4763: 'lazer', 4771: 'saude', 4772: 'compras', 4773: 'saude', 4774: 'saude', 4781: 'vest', 4782: 'vest', 4783: 'vest', 4784: 'compras', 4785: 'compras', 4789: 'compras', 4721: 'super', 6022: 'assin', 6021: 'assin', 6110: 'serv', 6120: 'serv', 6130: 'serv', 6190: 'serv', 5611: 'rest', 5612: 'rest', 5620: 'rest', 5510: 'viagem', 5590: 'viagem', 7500: 'pet', 7911: 'viagem', 7912: 'viagem', 7990: 'viagem' };
const CNAE2 = { 45: 'transp', 49: 'transp', 50: 'viagem', 51: 'viagem', 55: 'viagem', 56: 'rest', 47: 'compras', 58: 'assin', 59: 'assin', 60: 'assin', 61: 'serv', 62: 'serv', 63: 'serv', 69: 'serv', 74: 'serv', 75: 'pet', 77: 'serv', 79: 'viagem', 80: 'serv', 81: 'serv', 82: 'serv', 84: 'imp', 85: 'edu', 86: 'saude', 87: 'saude', 88: 'serv', 90: 'lazer', 91: 'lazer', 92: 'lazer', 93: 'lazer', 95: 'serv', 96: 'serv', 35: 'serv', 36: 'serv', 41: 'casa', 42: 'casa', 43: 'casa', 10: 'super', 11: 'rest', 46: 'compras' };
const cnaeSeg = c => { c = String(c || '').replace(/\D/g, ''); if (c.length < 4) return null; return CNAE4[+c.slice(0, 4)] || CNAE2[+c.slice(0, 2)] || null; };
const SEG_KW = [[/ifood|ifd\*|rappi|uber ?eats|loggi food|aiqfome|99 ?food/, 'deliv'], [/netflix|spotify|prime ?video|disney|hbo|max\b|youtube|globoplay|deezer|apple\.com|google ?(one|play)|icloud|assinatura|paramount|crunchyroll|amazon ?prime|microsoft|adobe|canva|chatgpt|openai/, 'assin'],
  [/restaur|lanchon|pizza|burger|padaria|caf[eé]|cafeteria|sorvet|churrasc|bar |boteco|pastelaria|a[cç]ai|outback|mcdonald|bk |subway|habib/, 'rest'], [/mercado|supermerc|atacad|carrefour|assa[ií]|hortifruti|p[aã]o de a[cç][uú]car|sacol[aã]o|extra |dia ?%|big |guanabara|zona sul|sams club|tenda/, 'super'],
  [/posto |combust|shell|ipiranga|petrobras|gasolina|ale |br mania/, 'comb'], [/uber|99 ?(pop|taxi|\*)?|cabify|indriver|metr[oô]|onibus|ônibus|estacion|ped[aá]gio|sem parar|veloe|conectcar|bilhete|ccr |bilhete [uú]nico|cptm/, 'transp'],
  [/farm|drog|raia|pacheco|pague menos|panvel|unimed|hospital|dentist|cl[ií]nica|laborat|odonto|consulta|amil|sulamerica|bradesco sa[uú]de|hapvida/, 'saude'], [/aluguel|condom[ií]nio|iptu|leroy|telhanorte|tok ?stok|etna|madeira ?madeira|c&c|dicico|imobili/, 'casa'],
  [/enel|light |cpfl|energia|sabesp|cedae|copasa|[aá]gua|internet|vivo|claro|tim |oi |net |telefone|comg[aá]s|naturgy|seguro|porto seguro/, 'serv'], [/escola|faculdade|curso|mensalidade|udemy|alura|coursera|duolingo|anhanguera|estacio|universidade|col[eé]gio/, 'edu'],
  [/ipva|imposto|receita federal|detran|multa|darf|gnre|prefeitura|tributo/, 'imp'], [/juros|iof|rotativo|cheque especial|encargo|anuidade|tarifa/, 'juros'],
  [/cinema|ingresso|show|festa|balada|steam|playstation|xbox|nintendo|smart ?fit|academia|bluefit|gympass|totalpass|eventim|sympla|ticket|parque|teatro/, 'lazer'], [/t[eê]nis|sapato|camis[ae]|cal[cç]a|vestido|roupa|zara|renner|c&a|riachuelo|hering|nike|adidas|marisa|centauro|farm rio|shein|lojas americanas moda|decathlon/, 'vest'],
  [/kabum|fast shop|apple store|samsung|dell|lenovo|ponto frio|casas bahia|magazine|xiaomi|pichau|terabyte|ricardo eletro/, 'eletro'], [/latam|gol |azul |booking|airbnb|decolar|hotel|hostel|123 ?milhas|maxmilhas|cvc|localiza|movida|unidas|pousada|hurb/, 'viagem'],
  [/pet ?shop|petz|cobasi|veterin|petlove|agropet/, 'pet'], [/amazon|shopee|magalu|magazine luiza|mercado ?livre|mercadolivre|aliexpress|americanas|shopping|loja|submarino|natura|botic[aá]rio|o botic|sephora|livraria|saraiva|tok/, 'compras']];
const nameSeg = d => { d = String(d || '').toLowerCase(); for (const [r, s] of SEG_KW) if (r.test(d + ' ')) return s; return null; };
const merchKey = d => { let k = String(d || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); k = k.split('*')[0] || k; k = k.replace(/\d+\/\d+/g, ' ').replace(/[^a-z& ]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!k) k = String(d).toLowerCase().trim(); return k.split(' ').slice(0, 3).join(' '); };
function resolveSeg(t) {
  const key = merchKey(t.desc), rule = (S.rules || []).find(r => key.includes(r.match));
  if (rule) return [rule.seg, 'rule'];
  const m = mccSeg(t.mcc); if (m) return [m, 'mcc'];
  const cn = t.cnpj && S.cnpjCache && S.cnpjCache[t.cnpj], cs = cn && cnaeSeg(cn.cnae); if (cs) return [cs, 'cnpj'];
  const nm = nameSeg(t.merchant || t.desc) || nameSeg(t.desc); if (nm) return [nm, 'name'];
  return ['outros', 'review'];
}
// reclassifica compras importadas (menos as que você mesmo escolheu)
function reseg() {
  S.tx.forEach(t => {
    if (t.type !== 'out' || !t.pid || t.rev || t.segSrc === 'user') return;
    const [seg, src] = resolveSeg(t); t.seg = seg; t.segSrc = src; t.cat = segOf(seg).cat;
  });
}
let cnpjBusy = false;
async function cnpjLookup() {
  if (cnpjBusy) return; cnpjBusy = true;
  try {
    S.cnpjCache = S.cnpjCache || {};
    const todo = [...new Set(S.tx.filter(t => t.cnpj && t.type === 'out' && !S.cnpjCache[t.cnpj]).map(t => t.cnpj))].slice(0, 30);
    let k = 0, fail = false;
    const worker = async () => { while (k < todo.length && !fail) { const c = todo[k++]; try { const r = await fetch('/api/cnpj?c=' + c); if (!r.ok) { fail = true; return; } const d = await r.json(); S.cnpjCache[c] = d.notFound ? { notFound: true } : { nome: d.nome, fantasia: d.fantasia, cnae: d.cnae, cnaeDescricao: d.cnaeDescricao }; } catch (e) { fail = true; } } };
    await Promise.all([worker(), worker(), worker()]);
    if (todo.length) { reseg(); save(); render(); }
  } finally { cnpjBusy = false; }
}

/* ===== estado ===== */
const KEY = 'caramelo.v1';
const DEF = () => ({ v: 1, settings: { name: '', theme: 'auto', income: 'fixed', selic: 12, tr: 1, onboarded: false, essentialEst: 0 }, accounts: [], cards: [], tx: [], goals: [], invest: [], budgets: {}, reserve: { saved: 0, monthly: 0 }, bills: [], rules: [], cnpjCache: {} });
let S = DEF();
let memStore = null;
function load() {
  try { const r = localStorage.getItem(KEY); if (r) S = Object.assign(DEF(), JSON.parse(r)); } catch (e) { if (memStore) S = memStore; }
}
function save() {
  memStore = S; _cache = null;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sem storage */ }
  if (S.settings && S.settings.cloud && typeof cloudSchedule === 'function') cloudSchedule();
}

/* ===== mascote: Caramelo ===== */
function dog(mood = 'happy', cls = '') {
  return `<svg class="dog ${mood} ${cls}" viewBox="0 0 120 120" role="img" aria-label="Caramelo, o cachorro mascote" data-a="bark">
<g class="head">
<polygon points="60,7 105.9,33.5 105.9,86.5 60,113 14.1,86.5 14.1,33.5" fill="#dd9440" stroke="#dd9440" stroke-width="6" stroke-linejoin="round"/>
<path d="M60 12q-9 24-7 46h14q2-22-7-46z" fill="#eab069" opacity=".75"/>
<g class="ear ear-l"><path d="M32 26C8 22 2 56 13 74c7 9 20-2 24-22z" fill="#9a5b1c"/></g>
<g class="ear ear-r"><path d="M88 26c24-4 30 30 19 48-7 9-20-2-24-22z" fill="#9a5b1c"/></g>
<ellipse cx="60" cy="82" rx="26" ry="20" fill="#f8dfb4"/>
<g class="eye"><ellipse cx="44" cy="52" rx="5.6" ry="6.9" fill="#0e0e0e"/><circle cx="46" cy="49.4" r="1.9" fill="#fff"/></g>
<g class="eye"><ellipse cx="76" cy="52" rx="5.6" ry="6.9" fill="#0e0e0e"/><circle cx="78" cy="49.4" r="1.9" fill="#fff"/></g>
<g class="pupils"></g>
<path class="m-c" d="M38 54q6-10 12 0M70 54q6-10 12 0" fill="none" stroke="#0e0e0e" stroke-width="4" stroke-linecap="round"/>
<path class="m-s" d="M38 52q6 6 12 0M70 52q6 6 12 0" fill="none" stroke="#0e0e0e" stroke-width="3.6" stroke-linecap="round"/>
<path class="m-w" d="M35 41q8-5 15 0M70 41q7-5 15 0" fill="none" stroke="#7a4410" stroke-width="3.2" stroke-linecap="round"/>
<path class="m-t" d="M70 40q7-6 15-2" fill="none" stroke="#7a4410" stroke-width="3.2" stroke-linecap="round"/>
<g class="tongue"><path d="M53 86q0 15 7 15t7-15z" fill="#ff7a8a"/><path d="M60 88v8" stroke="#e0566a" stroke-width="1.6" stroke-linecap="round"/></g>
<path d="M52 68q8-5 16 0-2 9-8 10-6-1-8-10z" fill="#1a1010"/><ellipse cx="57" cy="70" rx="3" ry="1.4" fill="#fff" opacity=".55"/>
<g fill="none" stroke="#1a1010" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
<path class="m-h" d="M60 78v5M60 83q-7 8-14 1M60 83q7 8 14 1"/>
<path class="m-h2" d="M60 78v4M47 82q13 14 26 0"/>
<path class="m-w" d="M60 78v4M60 82q-6-3-13 3M60 82q6-3 13 3"/>
</g>
<path class="sweat" d="M92 36q5 8 0 11-5-3 0-11z" fill="#6ec1f0"/>
<g class="conf"><path d="M12 14l4 4M108 10l-3 5M96 4l1 5M20 4l-1 5" stroke="#ffc21a" stroke-width="3" stroke-linecap="round"/><circle cx="8" cy="30" r="2.5" fill="#5b7cf0"/><circle cx="112" cy="26" r="2.5" fill="#e0623f"/><circle cx="104" cy="6" r="2" fill="#14a397"/></g>
<text class="zzz" x="90" y="30" font-size="14" font-weight="800" fill="#a39d94">z</text>
</g></svg>`;
}
const ICONS = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>', list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chart: '<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>', plan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>',
  paw: '<path d="M12 14.5c-3 0-5.2 2.2-5.2 4.2 0 1.6 1.6 2.1 3.1 2.1 1 0 1.6-.5 2.1-.5s1.1.5 2.1.5c1.5 0 3.1-.5 3.1-2.1 0-2-2.2-4.2-5.2-4.2z"/><ellipse cx="5.8" cy="10.2" rx="1.8" ry="2.4"/><ellipse cx="18.2" cy="10.2" rx="1.8" ry="2.4"/><ellipse cx="9.5" cy="6" rx="1.8" ry="2.4"/><ellipse cx="14.5" cy="6" rx="1.8" ry="2.4"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>', table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', plus: '<path d="M12 5v14M5 12h14"/>',
};
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;

/* ===== motor financeiro ===== */
let _cache = null;
const cardById = id => S.cards.find(c => c.id === id);
/* mês (índice) do vencimento da fatura em que a compra cai: fatura conhecida > mês informado > regra de fechamento */
function invoiceMonth(t, c) {
  if (t.billId) { const b = (S.bills || []).find(x => x.pid === t.billId); if (b) return idxOf(parseYmd(b.dueDate)); }
  if (t.inv) { const [y, m] = t.inv.split('-').map(Number); return y * 12 + m - 1; }
  const d = parseYmd(t.date), cm = idxOf(d) + (d.getDate() > c.closeDay ? 1 : 0);
  return cm + (c.dueDay > c.closeDay ? 0 : 1);
}
function cashStart(t) {
  const d = parseYmd(t.date), c = t.card && cardById(t.card);
  if (c) return { i: invoiceMonth(t, c), day: c.dueDay };
  return { i: idxOf(d), day: d.getDate() };
}
/* fatura de um cartão num mês de vencimento: compras (reais e parcelas previstas), total oficial e encargos */
function cardInvoice(cid, i) {
  const c = cardById(cid), items = allOcc().filter(o => o.tx.card === cid && o.i === i);
  const b = (S.bills || []).find(x => x.cardId === cid && idxOf(parseYmd(x.dueDate)) === i);
  const spent = sum(items, o => -o.amount), cur = invoiceMonth({ date: ymd(new Date()) }, c);
  return { cardId: cid, i, due: b ? parseYmd(b.dueDate) : dateOf(i, c.dueDay), items, spent, closed: !!b, open: !b && i === cur, total: b ? b.total : spent, adj: b ? b.total - spent : 0, minimum: b ? b.minimum : 0, charges: b ? b.charges : [], pending: items.filter(o => o.tx.status === 'pending').length };
}
const cardInvoices = (cid, from = nowIdx() - 2, to = nowIdx() + 6) => { const r = []; for (let i = from; i <= to; i++) r.push(cardInvoice(cid, i)); return r; };
function expand(t, i0, i1) {
  if (t.paused) return [];
  const out = [], s = cashStart(t), sign = t.type === 'in' ? 1 : -1, n = Math.max(1, t.installments | 0);
  const push = (i, a, k, N) => out.push({ tx: t, i, date: dateOf(i, s.day), abs: a, amount: sign * a, k, n: N });
  if (t.recurring === 'monthly') {
    const end = t.until ? idxOf(parseYmd(t.until)) : Infinity;
    for (let i = Math.max(s.i, i0); i <= Math.min(i1, end); i++) push(i, t.amount, 0, 1);
  } else if (n > 1) {
    const base = Math.floor(t.amount / n);
    for (let k = 0; k < n; k++) { const i = s.i + k; if (i < i0 || i > i1) continue; push(i, k === n - 1 ? t.amount - base * (n - 1) : base, k + 1, n); }
  } else if (s.i >= i0 && s.i <= i1) push(s.i, t.amount, 0, 1);
  return out;
}
const nowIdx = () => idxOf(new Date());
function allOcc() {
  if (_cache) return _cache;
  const n = nowIdx(), occ = [];
  for (const t of S.tx) occ.push(...expand(t, n - 14, n + 40));
  occ.sort((a, b) => a.date - b.date);
  return (_cache = occ);
}
function accBalance(a) {
  const since = a.since, eod = new Date(); eod.setHours(23, 59, 59);
  const first = S.accounts[0] && S.accounts[0].id, ids = S.accounts.map(x => x.id);
  return a.initial + sum(allOcc().filter(o => {
    const id = ids.includes(o.tx.acc) ? o.tx.acc : first;
    if (id !== a.id || o.date > eod) return false;
    return o.date.getTime() > since || ((o.tx.at || 0) > since && o.n <= 1 && o.tx.recurring !== 'monthly');
  }), o => o.amount);
}
function analyze() {
  const n = nowIdx(), today = new Date(), occ = allOcc();
  const eod = new Date(); eod.setHours(23, 59, 59);
  const saldo = sum(S.accounts, accBalance);
  const pend = occ.filter(o => o.i === n && o.date > eod);
  const pendIn = sum(pend.filter(o => o.amount > 0), o => o.amount), pendOut = sum(pend.filter(o => o.amount < 0), o => -o.amount);
  const months = []; let run = saldo + pendIn - pendOut;
  for (let k = 0; k < 12; k++) {
    const i = n + k, items = occ.filter(o => o.i === i);
    const inc = sum(items.filter(o => o.amount > 0), o => o.amount), outs = items.filter(o => o.amount < 0), out = sum(outs, o => -o.amount);
    const g = { fixas: 0, parcelas: 0, avulsas: 0 };
    outs.forEach(o => { g[o.n > 1 ? 'parcelas' : o.tx.recurring === 'monthly' ? 'fixas' : 'avulsas'] += o.abs; });
    if (k > 0) run += inc - out;
    months.push({ k, i, inc, out, net: inc - out, items, g, saldo: run });
  }
  const m0 = months[0], catTotals = {};
  m0.items.filter(o => o.amount < 0).forEach(o => { catTotals[o.tx.cat] = (catTotals[o.tx.cat] || 0) + o.abs; });
  const needs = sum(Object.entries(catTotals).filter(([c]) => catOf(c).g === 'needs'), x => x[1]);
  const wants = sum(Object.entries(catTotals).filter(([c]) => catOf(c).g === 'wants'), x => x[1]);
  const debt = catTotals.dividas || 0;
  const income = m0.inc || Math.max(...months.map(m => m.inc), 0);
  const essential = needs - (catTotals.impostos || 0) || S.settings.essentialEst || 0;
  const mult = S.settings.income === 'variable' ? 6 : 3;
  const target = mult * essential, rs = S.reserve.saved || 0;
  const invTotal = sum(S.invest, i => i.amount);
  const crunch = months.find(m => m.net < 0);
  const posNet = months.filter(m => m.net > 0);
  const avgNet = months.length ? Math.round(sum(months, m => m.net) / 12) : 0;
  const rate = income > 0 ? m0.net / income : 0;
  const budgetRows = Object.entries(S.budgets).filter(([, v]) => v > 0).map(([c, lim]) => ({ c, lim, used: catTotals[c] || 0 }));
  const subs = occ.filter(o => o.i === n && o.tx.cat === 'assinaturas' && o.amount < 0);
  const m = { n, today, saldo, pendIn, pendOut, left: saldo + pendIn - pendOut, months, m0, catTotals, needs, wants, debt, income, essential, mult, target, rs, rsMonths: essential > 0 ? rs / essential : 0, invTotal, crunch, avgNet, rate, budgetRows, subs, posNet };
  m.score = score(m);
  m.mood = !S.settings.onboarded ? 'happy' : crunch && crunch.k <= 3 && crunch.net < -income * 0.05 ? 'worried' : m.left < 0 ? 'worried' : (rate >= .2 && m.rsMonths >= m.mult) ? 'celebrate' : 'happy';
  return m;
}
function score(m) {
  if (!m.income) return 0;
  let s = clamp(m.rate / 0.2, 0, 1) * 40;
  s += m.target ? clamp(m.rs / m.target, 0, 1) * 30 : 15;
  s += m.months.every(x => x.net >= 0) ? 15 : m.months.filter(x => x.net < 0).length <= 2 ? 7 : 0;
  s += m.budgetRows.length ? (m.budgetRows.every(b => b.used <= b.lim) ? 15 : 5) : 8;
  if (m.debt > 0) s -= 8;
  return Math.round(clamp(s, 0, 100));
}
const reasonOf = mo => {
  const big = [...mo.items.filter(o => o.amount < 0)].filter(o => o.tx.recurring !== 'monthly').sort((a, b) => b.abs - a.abs)[0];
  return big ? big.tx.desc : null;
};
/* ===== dicas ===== */
function tips(m) {
  const t = [], inc = m.income;
  if (!inc && !S.tx.length) return [{ lvl: 'info', title: 'Vamos começar?', body: 'Registre sua renda e seus gastos (ou faça o diagnóstico) e eu começo a fazer as contas para você.', act: { l: 'Fazer diagnóstico', a: 'startOb' } }];
  const cr = m.crunch;
  if (cr) {
    const sh = -cr.net, why = reasonOf(cr), before = cr.k;
    if (before >= 1) {
      const per = Math.ceil(sh / before / 100) * 100;
      t.push({ p: 98, lvl: 'warn', title: `Em ${mLong(cr.i)} o mês fecha ${fmtR(sh)} abaixo`, body: `${why ? `Por causa de “${why}”. ` : ''}Separando ${fmtR(per)} por mês até lá (${before} ${before > 1 ? 'meses' : 'mês'}), ${mLong(cr.i)} fecha no zero.`, act: { l: `Separar ${fmtR(per)}/mês`, a: 'sepGoal', d: { name: why || 'Mês apertado de ' + mLong(cr.i), target: sh, k: cr.k } } });
    } else t.push({ p: 99, lvl: 'bad', title: `Este mês fecha ${fmtR(sh)} abaixo`, body: `As saídas passam das entradas${why ? ` (maior peso: “${why}”)` : ''}. Revise gastos variáveis ou adie uma compra.`, act: { l: 'Ver os 12 meses', a: 'goto', d: { v: 'proj' } } });
  }
  if (m.left < 0) t.push({ p: 100, lvl: 'bad', title: 'Seu saldo não cobre o que ainda vai cair', body: `Faltam ${fmtR(-m.left)} para fechar o mês. Antes de gastar mais, veja o que dá para adiar ou renegociar.` });
  if (inc > 0) {
    if (m.rate < 0.05 && m.m0.net >= 0) t.push({ p: 80, lvl: 'warn', title: 'Sobra muito pouco da sua renda', body: `Você guarda cerca de ${Math.round(m.rate * 100)}% da renda. A meta inicial é 10%: ${fmtR(inc * .1)} por mês. Escolha uma categoria para baixar um pouco.` });
    else if (m.rate >= 0.2) t.push({ p: 30, lvl: 'good', title: 'Ótimo ritmo de poupança', body: `Sobram ${Math.round(m.rate * 100)}% da sua renda. Mantenha, e deixe o dinheiro com destino: reserva primeiro, metas depois.` });
    else if (m.rate >= 0.1) t.push({ p: 35, lvl: 'good', title: 'Você está acima de 10% de poupança', body: `Sobram ${Math.round(m.rate * 100)}% da renda. Para chegar a 20%, faltam ${fmtR(inc * .2 - m.m0.net)} por mês.` });
    const needsP = pct(m.needs, inc), wantsP = pct(m.wants, inc);
    if (wantsP > 30) t.push({ p: 70, lvl: 'warn', title: `Desejos levam ${wantsP}% da renda`, body: `A regra 50/30/20 sugere até 30% para lazer, delivery, compras e assinaturas. Aqui são ${fmtR(m.wants)}; uns ${fmtR(m.wants - inc * .3)} a menos já ajustam.` });
    if (needsP > 55) t.push({ p: 60, lvl: 'warn', title: `Necessidades pesam ${needsP}% da renda`, body: 'Moradia, mercado, saúde e contas passam dos 50% de referência. Vale renegociar contratos (internet, plano, seguro) e comparar preços do mercado.' });
    const par = sum(m.m0.items.filter(o => o.n > 1 && o.amount < 0), o => o.abs);
    if (pct(par, inc) >= 20) t.push({ p: 65, lvl: 'warn', title: `Parcelas comprometem ${pct(par, inc)}% da renda`, body: `São ${fmtR(par)} por mês em parcelas. Evite novas parcelas até uma delas terminar; use o simulador antes de comprar.`, act: { l: 'Simular compra', a: 'goto', d: { v: 'plan', sub: 'sim' } } });
  }
  if (m.debt > 0) t.push({ p: 95, lvl: 'bad', title: 'Você está pagando juros', body: `${fmtR(m.debt)} neste mês em juros e encargos. Dívida cara (rotativo, cheque especial) vem antes de qualquer investimento: quite ou renegocie primeiro.` });
  if (m.target > 0 && m.rs < m.target) {
    const falta = m.target - m.rs, mo = S.reserve.monthly || Math.max(0, Math.round(m.avgNet * .5 / 100) * 100);
    t.push({ p: 75, lvl: 'warn', title: `Reserva cobre ${m.rsMonths.toFixed(1).replace('.', ',')} de ${m.mult} meses`, body: mo > 0 ? `Faltam ${fmtR(falta)}. Guardando ${fmtR(mo)} por mês, você chega lá em ${Math.ceil(falta / mo)} meses.` : `Faltam ${fmtR(falta)}. Mesmo R$ 50 por mês já cria o hábito.`, act: { l: 'Ver reserva', a: 'goto', d: { v: 'plan', sub: 'res' } } });
  } else if (m.target > 0) t.push({ p: 25, lvl: 'good', title: 'Reserva de emergência completa', body: `${m.rsMonths.toFixed(1).replace('.', ',')} meses de despesas essenciais guardados. Agora dá para direcionar a sobra para metas.` });
  if (S.settings.income === 'variable') t.push({ p: 20, lvl: 'info', title: 'Renda variável pede mais folga', body: 'Com renda que oscila, a reserva ideal é de 6 meses. Nos meses fortes, guarde a diferença antes de gastar.' });
  m.budgetRows.filter(b => b.used > b.lim).forEach(b => t.push({ p: 85, lvl: 'bad', title: `${catOf(b.c).e} ${catOf(b.c).n} passou ${fmtR(b.used - b.lim)} do combinado`, body: `Limite de ${fmtR(b.lim)} e já são ${fmtR(b.used)}. Dá para compensar em outra categoria ou ajustar o limite com consciência.`, act: { l: 'Ver orçamento', a: 'goto', d: { v: 'plan', sub: 'orc' } } }));
  m.budgetRows.filter(b => b.used <= b.lim && b.used > b.lim * .85).forEach(b => t.push({ p: 55, lvl: 'warn', title: `${catOf(b.c).e} ${catOf(b.c).n} está em ${pct(b.used, b.lim)}% do limite`, body: `Restam ${fmtR(b.lim - b.used)} até o fim do mês. Segure um pouco.` }));
  if (m.subs.length >= 2) { const tot = sum(m.subs, o => o.abs); t.push({ p: 50, lvl: 'info', title: `${m.subs.length} assinaturas somam ${fmtR(tot)} por mês`, body: `Em um ano são ${fmtR(tot * 12)}. Cancele as que você não usou nos últimos 30 dias.` }); }
  const del = m.catTotals.delivery || 0;
  if (inc > 0 && del / inc > .08) t.push({ p: 52, lvl: 'warn', title: `Delivery está em ${pct(del, inc)}% da renda`, body: `Cozinhar duas refeições a mais por semana pode poupar uns ${fmtR(del * .3)} por mês.` });
  const ends = []; const seen = new Set();
  allOcc().filter(o => o.n > 1 && o.k === o.n && o.i > m.n && o.i <= m.n + 11 && o.tx.type === 'out').forEach(o => { if (!seen.has(o.tx.id)) { seen.add(o.tx.id); ends.push(o); } });
  if (ends.length) { const o = ends.sort((a, b) => a.i - b.i)[0], par = Math.floor(o.tx.amount / o.n); t.push({ p: 45, lvl: 'good', title: `Em ${mLong(o.i)} termina “${o.tx.desc}”`, body: `A parcela de ${fmtR(par)} sai da conta. Combine desde já de levar esse valor para a reserva ou uma meta, para não sumir no consumo.` }); }
  const idle = S.invest.filter(i => /poupan/i.test(i.name + i.type) && i.amount >= 100000);
  if (idle.length) t.push({ p: 40, lvl: 'info', title: 'Compare onde seu dinheiro rende', body: `Você tem ${fmtR(sum(idle, i => i.amount))} na poupança. Na aba Investir, compare com CDB e Tesouro Selic. É uma comparação, não uma indicação.`, act: { l: 'Comparar', a: 'goto', d: { v: 'plan', sub: 'inv' } } });
  S.goals.forEach(g => { if (g.deadline) { const mm = Math.max(1, monthsLeft(g.deadline)), need = Math.ceil((g.target - g.saved) / mm); if (g.target > g.saved && m.avgNet > 0 && need > m.avgNet) t.push({ p: 58, lvl: 'warn', title: `Meta “${g.name}” não cabe no prazo`, body: `Precisa de ${fmtR(need)} por mês e sobram em média ${fmtR(m.avgNet)}. Estenda o prazo ou reduza o valor.` }); } });
  if (!t.length || t.every(x => x.lvl === 'good')) t.push({ p: 10, lvl: 'good', title: 'Tudo no azul por aqui', body: 'Seus próximos meses estão equilibrados. Continue lançando os gastos para eu manter as contas em dia.' });
  cardTips(m).forEach(x => t.push(x));
  t.sort((a, b) => (b.p || 0) - (a.p || 0));
  return t;
}
const monthsLeft = dl => { const d = parseYmd(dl.length === 7 ? dl + '-01' : dl); return idxOf(d) - nowIdx(); };

/* ===== UI base ===== */
const UI = { view: 'home', sub: { plan: 'sim', more: 'proj', lanc: 'ent' }, cd: { card: 'all', i: null, grp: 'date' }, k: 0, off: 0, flt: 'all', q: '', sim: { desc: '', total: 0, n: 1, start: 0, card: false, wait: null }, chat: [], inv: { amount: 0, months: 12 }, ob: null };
let M = null;
const NAV = [['home', 'Início', 'home'], ['cards', 'Cartões', 'card'], ['tx', 'Lançamentos', 'list'], ['sheet', 'Planilha', 'table'], ['tips', 'Caramelo', 'paw'], ['more', 'Mais', 'more']];
function applyTheme() {
  const t = S.settings.theme === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : S.settings.theme;
  document.documentElement.dataset.theme = t;
  const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = t === 'light' ? '#faf7f2' : '#0c0c0c';
}
function toast(msg, act) {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act.label; b.addEventListener('click', () => { t.remove(); act.fn(); }); t.append(b); }
  document.body.querySelectorAll('.toast').forEach(x => x.remove()); document.body.append(t); setTimeout(() => t.remove(), act ? 6000 : 2600);
}
const how = (txt, title = 'Como ler esta tela') => `<details class="how"><summary>${title}</summary><p>${txt}</p></details>`;
function openSheet(title, body, onSubmit) {
  closeSheet();
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'sheet';
  ov.innerHTML = `<form class="sheet" novalidate><header><h2>${title}</h2><button type="button" class="x" data-a="closeSheet" aria-label="Fechar">✕</button></header>${body}</form>`;
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeSheet(); });
  ov.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (onSubmit && onSubmit(Object.fromEntries(new FormData(e.target)), e.target) !== false) closeSheet(); });
  document.body.append(ov);
  const f = ov.querySelector('input:not([type=hidden]),select'); if (f && matchMedia('(min-width:700px)').matches) f.focus();
}
function closeSheet() { const s = $('#sheet'); if (s) s.remove(); }
const confirmBox = (msg, ok) => { if (confirm(msg)) ok(); };
const field = (l, inner) => `<label>${l}${inner}</label>`;
const moneyIn = (name, v = 0, ph = '0,00') => `<input name="${name}" inputmode="decimal" placeholder="${ph}" value="${v ? num2(v) : ''}" autocomplete="off">`;
const catOpts = (type, sel) => (type === 'in' ? CATS_IN : CATS).map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.e} ${c.n}</option>`).join('');
const payOpts = sel => S.accounts.map(a => `<option value="acc:${a.id}" ${sel === 'acc:' + a.id ? 'selected' : ''}>🏦 ${esc(a.name)}</option>`).join('') + S.cards.map(c => `<option value="card:${c.id}" ${sel === 'card:' + c.id ? 'selected' : ''}>💳 ${esc(c.name)}</option>`).join('');
const monthOpts = (sel, from = 0, to = 11) => Array.from({ length: to - from + 1 }, (_, j) => { const k = from + j, i = nowIdx() + k; return `<option value="${k}" ${k === sel ? 'selected' : ''}>${k === 0 ? 'Este mês' : mLong(i) + (mYear(i) !== mYear(nowIdx()) ? ' ' + mYear(i) : '')}</option>`; }).join('');
const pillNet = n => n >= 0 ? `<span class="ok">+${fmtR(n)}</span>` : `<span class="bad">−${fmtR(-n)}</span>`;

/* ===== formulário de lançamento ===== */
const catChips = (type, sel) => type === 'in' ? CATS_IN.map(c => `<label class="cc"><input type="radio" name="cat" value="${c.id}" ${c.id === sel ? 'checked' : ''}><span>${c.e} ${c.n}</span></label>`).join('') : SEGS.map(c => `<label class="cc"><input type="radio" name="seg" value="${c.id}" ${c.id === sel ? 'checked' : ''}><span>${c.e} ${c.n}</span></label>`).join('');
function txForm(id, pre = {}) {
  if (!S.accounts.length) { toast('Crie uma conta primeiro.'); return accountForm(); }
  const t = id ? S.tx.find(x => x.id === id) : null;
  const type = t ? t.type : pre.type || 'out';
  const v = t || { date: ymd(new Date()), cat: type === 'in' ? 'salario' : 'mercado', installments: 1, recurring: 'none', ...pre };
  const adv = (pre.recurring === 'monthly') || t && (t.card || t.installments > 1 || t.recurring === 'monthly' || t.est);
  const body = `<div class="seg" style="margin-top:8px"><button type="button" data-a="txType" data-t="out" class="${type === 'out' ? 'on' : ''}">Saída</button><button type="button" data-a="txType" data-t="in" class="${type === 'in' ? 'on in' : ''}">Entrada</button></div>
  <input type="hidden" name="type" value="${type}">
  <label class="amt">${v.installments > 1 ? 'Valor total' : 'Quanto?'}<span class="amtbox"><b>R$</b><input name="amount" inputmode="decimal" placeholder="0,00" value="${v.amount ? num2(v.amount) : ''}" autocomplete="off" aria-label="Valor"></span></label>
  <label>Categoria</label><div class="chips" id="catchips" role="radiogroup" aria-label="Categoria">${catChips(type, type === 'in' ? v.cat : v.seg || segFromCat(v.cat))}</div>
  ${t && (t.mcc || t.cnpj || t.merchant || t.source === 'pluggy') ? `<p class="small muted" style="margin-top:8px">Detalhes: ${[t.merchant && esc(t.merchant), t.mcc && 'MCC ' + esc(t.mcc), t.cnpj && 'CNPJ ' + esc(t.cnpj) + ((S.cnpjCache || {})[t.cnpj] && (S.cnpjCache[t.cnpj].fantasia || S.cnpjCache[t.cnpj].nome) ? ' (' + esc(S.cnpjCache[t.cnpj].fantasia || S.cnpjCache[t.cnpj].nome) + ')' : ''), t.segSrc && SEG_SRC[t.segSrc] && 'segmento ' + SEG_SRC[t.segSrc], t.card && cardById(t.card) && esc(cardById(t.card).name), t.acc && S.accounts.find(a => a.id === t.acc) && esc(S.accounts.find(a => a.id === t.acc).name)].filter(Boolean).join(' · ') || 'importado do banco'}</p>` : ''}
  ${field('Descrição (opcional)', `<input name="desc" value="${esc(v.desc || '')}" placeholder="Ex.: Mercado do mês, Salário, Netflix" autocomplete="off">`)}
  <label>Quando</label><div class="row wrapx" style="gap:8px"><button type="button" class="chip" data-a="dateQ" data-d="0">Hoje</button><button type="button" class="chip" data-a="dateQ" data-d="-1">Ontem</button><input type="date" name="date" value="${v.date}" aria-label="Data" style="flex:1;min-width:150px"></div>
  <details class="more" ${adv ? 'open' : ''}><summary>Mais opções: cartão, parcelas, repetir</summary>
  ${field(type === 'in' ? 'Cai em' : 'Pago com', `<select name="pay">${payOpts(v.card ? 'card:' + v.card : 'acc:' + (v.acc || S.accounts[0].id))}</select>`)}
  ${field('Parcelas (compra parcelada)', `<input type="number" name="installments" min="1" max="60" value="${v.installments || 1}" inputmode="numeric">`)}
  <label class="chk"><input type="checkbox" name="recurring" ${v.recurring === 'monthly' ? 'checked' : ''}> Repete todo mês (aluguel, salário, assinatura)</label>
  <label class="chk"><input type="checkbox" name="est" ${v.est ? 'checked' : ''}> O valor é uma estimativa</label></details>
  <div class="row" style="margin-top:22px"><button class="btn grow lg">${t ? 'Salvar' : 'Adicionar'}</button>${t ? `<button type="button" class="btn danger" data-a="delTx" data-id="${t.id}">Excluir</button>` : ''}</div>`;
  openSheet(t ? 'Editar lançamento' : 'Novo lançamento', body, f => {
    const amount = parseMoney(f.amount);
    if (amount <= 0) { toast('Digite o valor.'); const i = $('#sheet [name=amount]'); if (i) i.focus(); return false; }
    const seg = f.type === 'out' ? f.seg || 'outros' : '', cat = f.type === 'in' ? f.cat || 'outras_in' : segOf(seg).cat, [kind, pid] = (f.pay || '').split(':');
    const rec = {
      ...(t || {}), id: t ? t.id : uid(), type: f.type, desc: (f.desc || '').trim() || catOf(cat).n, amount, date: f.date || ymd(new Date()), cat, acc: kind === 'acc' ? pid : null, card: kind === 'card' ? pid : null,
      installments: f.recurring ? 1 : clamp(parseInt(f.installments) || 1, 1, 60), recurring: f.recurring ? 'monthly' : 'none', est: !!f.est, at: t ? t.at : Date.now(), pid: t ? t.pid : undefined, rev: t ? true : undefined, seg: seg || undefined, segSrc: seg ? (t && t.seg === seg ? t.segSrc : 'user') : undefined,
    };
    const segChanged = t && seg && t.seg !== seg && t.pid, key = merchKey(rec.desc);
    if (t) S.tx[S.tx.indexOf(t)] = rec; else S.tx.push(rec);
    save(); render(); toast(t ? 'Lançamento salvo' : 'Lançamento adicionado ✓');
    if (segChanged && key.length > 2 && confirm(`Aplicar "${segOf(seg).n}" a todas as compras de "${rec.desc.split('*')[0].trim()}"?\nAs próximas sincronizações também seguirão essa regra.`)) {
      S.rules = (S.rules || []).filter(r => r.match !== key); S.rules.push({ match: key, seg });
      S.tx.forEach(x => { if (x !== rec && x.type === 'out' && x.pid && x.segSrc !== 'user' && merchKey(x.desc).includes(key)) { x.seg = seg; x.segSrc = 'rule'; x.cat = segOf(seg).cat; } });
      save(); render(); toast('Regra criada ✓');
    }
  });
}
function accountForm(id) {
  const a = S.accounts.find(x => x.id === id);
  openSheet(a ? 'Ajustar conta' : 'Nova conta', `${field('Nome', `<input name="name" value="${esc(a?.name || '')}" placeholder="Ex.: Nubank, Itaú, Carteira" required>`)}${field(a ? 'Saldo de hoje (R$)' : 'Saldo de hoje (R$)', moneyIn('bal', a ? accBalance(a) : 0))}
  <p class="small muted" style="margin-top:8px">A partir daqui eu somo e subtraio seus lançamentos. Seu dinheiro continua no banco: o app só registra.</p>
  <div class="row" style="margin-top:18px"><button class="btn grow">Salvar</button>${a && S.accounts.length > 1 ? `<button type="button" class="btn danger" data-a="delAcc" data-id="${a.id}">Excluir</button>` : ''}</div>`, f => {
    if (!f.name.trim()) return false;
    const bal = parseMoney(f.bal);
    if (a) { a.name = f.name.trim(); a.initial = bal; a.since = Date.now(); } else S.accounts.push({ id: uid(), name: f.name.trim(), initial: bal, since: Date.now() });
    save(); render();
  });
}
function cardForm(id) {
  const c = S.cards.find(x => x.id === id);
  openSheet(c ? 'Editar cartão' : 'Novo cartão', `${field('Nome', `<input name="name" value="${esc(c?.name || '')}" placeholder="Ex.: Cartão Nubank" required>`)}
  <div class="row"><div class="grow">${field('Dia do fechamento', `<input type="number" name="close" min="1" max="31" value="${c?.closeDay || 5}">`)}</div><div class="grow">${field('Dia do vencimento', `<input type="number" name="due" min="1" max="31" value="${c?.dueDay || 12}">`)}</div></div>
  ${field('Limite (R$)', moneyIn('limit', c?.limit || 0))}
  <p class="small muted" style="margin-top:8px">Compras feitas depois do fechamento entram na fatura do mês seguinte. A parcela só pesa no mês em que a fatura vence.</p>
  <div class="row" style="margin-top:18px"><button class="btn grow">Salvar</button>${c ? `<button type="button" class="btn danger" data-a="delCard" data-id="${c.id}">Excluir</button>` : ''}</div>`, f => {
    if (!f.name.trim()) return false;
    const o = { name: f.name.trim(), closeDay: clamp(parseInt(f.close) || 5, 1, 31), dueDay: clamp(parseInt(f.due) || 12, 1, 31), limit: parseMoney(f.limit) };
    if (c) Object.assign(c, o); else S.cards.push({ id: uid(), ...o });
    save(); render();
  });
}
function goalForm(id, pre = {}) {
  const g = S.goals.find(x => x.id === id) || null, v = g || pre;
  openSheet(g ? 'Editar meta' : 'Nova meta', `${field('Nome da meta', `<input name="name" value="${esc(v.name || '')}" placeholder="Ex.: Viagem, Celular novo" required>`)}
  <div class="row"><div class="grow">${field('Valor (R$)', moneyIn('target', v.target))}</div><div class="grow">${field('Já guardado (R$)', moneyIn('saved', v.saved))}</div></div>
  ${field('Prazo (opcional)', `<input type="month" name="deadline" value="${v.deadline || ''}">`)}
  <div class="row" style="margin-top:18px"><button class="btn grow">Salvar</button>${g ? `<button type="button" class="btn danger" data-a="delGoal" data-id="${g.id}">Excluir</button>` : ''}</div>`, f => {
    const target = parseMoney(f.target); if (!f.name.trim() || target <= 0) { toast('Informe nome e valor.'); return false; }
    const o = { name: f.name.trim(), target, saved: parseMoney(f.saved), deadline: f.deadline || '' };
    if (g) Object.assign(g, o); else S.goals.push({ id: uid(), ...o });
    save(); render(); toast('Meta salva');
  });
}
function aporteForm(kind, id) {
  const g = kind === 'goal' ? S.goals.find(x => x.id === id) : null;
  openSheet('Guardar dinheiro', `<p class="muted small">${g ? esc(g.name) : 'Reserva de emergência'}</p>${field('Valor guardado (R$)', moneyIn('v'))}<p class="small muted" style="margin-top:8px">Use valor negativo para retirar. O dinheiro continua no seu banco.</p><button class="btn block" style="margin-top:16px">Confirmar</button>`, f => {
    const v = parseMoney(f.v); if (!v) return false;
    if (g) g.saved = Math.max(0, g.saved + v); else S.reserve.saved = Math.max(0, S.reserve.saved + v);
    save(); render(); toast('Anotado! 🐾');
  });
}
function investForm(id) {
  const i = S.invest.find(x => x.id === id);
  openSheet(i ? 'Editar aplicação' : 'Nova aplicação', `${field('Nome', `<input name="name" value="${esc(i?.name || '')}" placeholder="Ex.: Poupança, CDB liquidez diária" required>`)}
  <div class="row"><div class="grow">${field('Valor hoje (R$)', moneyIn('amount', i?.amount))}</div><div class="grow">${field('Quanto você pôs (R$)', moneyIn('put', i?.put))}</div></div>
  ${field('Resgate', `<input name="liq" value="${esc(i?.liq || 'No mesmo dia')}">`)}
  <div class="row" style="margin-top:18px"><button class="btn grow">Salvar</button>${i ? `<button type="button" class="btn danger" data-a="delInv" data-id="${i.id}">Excluir</button>` : ''}</div>`, f => {
    const amount = parseMoney(f.amount); if (!f.name.trim() || amount <= 0) return false;
    const o = { name: f.name.trim(), amount, put: parseMoney(f.put) || amount, liq: f.liq };
    if (i) Object.assign(i, o); else S.invest.push({ id: uid(), ...o });
    save(); render();
  });
}
function budgetForm() {
  openSheet('Limites por categoria', `<p class="muted small">Quanto você combina de gastar por mês. Deixe vazio para não limitar.</p>${CATS.filter(c => c.id !== 'dividas').map(c => field(`${c.e} ${c.n}`, moneyIn('b_' + c.id, S.budgets[c.id]))).join('')}<button class="btn block" style="margin-top:16px">Salvar limites</button>`, f => {
    S.budgets = {}; CATS.forEach(c => { const v = parseMoney(f['b_' + c.id]); if (v > 0) S.budgets[c.id] = v; });
    save(); render(); toast('Limites salvos');
  });
}

/* ===== gráficos ===== */
function barChart(months, sel) {
  const W = 640, H = 230, L = 6, B = 30, T = 14, bw = (W - L * 2) / 12;
  const mx = Math.max(1, ...months.map(m => Math.max(m.out, m.inc))) * 1.1, y = v => H - B - (v / mx) * (H - B - T);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Saídas e entradas dos próximos 12 meses" width="100%">`;
  const cols = { fixas: 'var(--c1)', parcelas: 'var(--c2)', avulsas: 'var(--c3)' };
  months.forEach((m, j) => {
    const x = L + j * bw + bw * .14, w = bw * .72; let acc = 0;
    s += `<g class="m" data-a="pickMonth" data-k="${m.k}"><rect x="${L + j * bw}" y="0" width="${bw}" height="${H}" fill="${m.k === sel ? 'var(--s2)' : 'transparent'}" rx="10"/>`;
    ['fixas', 'parcelas', 'avulsas'].forEach(g => { const v = m.g[g]; if (v > 0) { const h = (v / mx) * (H - B - T); s += `<rect x="${x}" y="${y(acc + v)}" width="${w}" height="${h}" fill="${cols[g]}" rx="3"/>`; acc += v; } });
    s += `<line x1="${x - 3}" x2="${x + w + 3}" y1="${y(m.inc)}" y2="${y(m.inc)}" stroke="var(--tx)" stroke-width="2.5" stroke-dasharray="4 3" stroke-linecap="round"/>`;
    s += `<text x="${L + j * bw + bw / 2}" y="${H - 11}" text-anchor="middle" font-size="12.5" font-weight="${m.k === sel ? 800 : 600}" fill="${m.net < 0 ? 'var(--bad)' : 'var(--mut)'}">${mLabel(m.i)}</text></g>`;
  });
  return s + '</svg>';
}
function lineChart(months) {
  const W = 640, H = 96, P = 8, vals = months.map(m => m.saldo), mn = Math.min(0, ...vals), mx = Math.max(1, ...vals), y = v => H - P - ((v - mn) / (mx - mn || 1)) * (H - P * 2), x = j => P + (j * (W - P * 2)) / 11;
  const d = vals.map((v, j) => `${j ? 'L' : 'M'}${x(j).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const dots = vals.map((v, j) => `<circle cx="${x(j)}" cy="${y(v)}" r="3.5" fill="${v < 0 ? 'var(--bad)' : 'var(--acc)'}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Saldo projetado"><line x1="${P}" x2="${W - P}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)" stroke-width="1.5"/><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}</svg>`;
}
function netChart(base, after) {
  const W = 640, H = 190, B = 26, T = 10, bw = W / 12, mx = Math.max(1, ...base.map(Math.abs), ...after.map(Math.abs)) * 1.1, z = (H - B + T) / 2, sc = (H - B - T) / 2 / mx;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Sobra por mês com a compra">`;
  base.forEach((b, j) => {
    const a = after[j], x = j * bw + bw * .16, w = bw * .68, hb = Math.abs(b) * sc, ha = Math.abs(a) * sc;
    s += `<rect x="${x}" y="${b >= 0 ? z - hb : z}" width="${w}" height="${hb}" fill="var(--s3)" rx="3"/>`;
    s += `<rect x="${x + w * .18}" y="${a >= 0 ? z - ha : z}" width="${w * .64}" height="${ha}" fill="${a < 0 ? 'var(--bad)' : 'var(--acc)'}" rx="3"/>`;
    s += `<text x="${j * bw + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${a < 0 ? 'var(--bad)' : 'var(--mut)'}">${mLabel(nowIdx() + j)}</text>`;
  });
  return s + `<line x1="0" x2="${W}" y1="${z}" y2="${z}" stroke="var(--line)" stroke-width="1.5"/></svg>`;
}
function donut(parts, center) {
  const tot = sum(parts, p => p.v) || 1, R = 52, C = 2 * Math.PI * R; let off = 0;
  const arcs = parts.filter(p => p.v > 0).map(p => { const len = (p.v / tot) * C, el = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${p.c}" stroke-width="20" stroke-dasharray="${Math.max(0, len - 1.5)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += len; return el; }).join('');
  return `<svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="Distribuição"><circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--s3)" stroke-width="20"/>${arcs}<text x="70" y="68" text-anchor="middle" font-size="13" font-weight="800" fill="var(--tx)">${center[0]}</text><text x="70" y="84" text-anchor="middle" font-size="9.5" fill="var(--mut)">${center[1]}</text></svg>`;
}

/* ===== telas ===== */
function occRow(o) {
  const c = catOf(o.tx.cat), card = o.tx.card && cardById(o.tx.card);
  return `<button class="item" data-a="editTx" data-id="${o.tx.id}"><span class="ico">${c.e}</span><span class="grow"><span class="t">${esc(o.tx.desc)}</span><span class="sub" style="display:block">${fdate(o.date)} · ${esc(c.n)}${card ? ' · ' + esc(card.name) : ''}${o.n > 1 ? ` · parcela ${o.k}/${o.n}` : ''}${o.tx.recurring === 'monthly' ? ' · todo mês' : ''}${o.tx.est ? ' · estimativa' : ''}${o.tx.segSrc && o.tx.segSrc !== 'review' && o.tx.pid ? ` · <span class="muted" title="Segmento ${SEG_SRC[o.tx.segSrc]}">${SEG_SRC[o.tx.segSrc]}</span>` : ''}${needsReview(o) ? ' · <b class="warn">revisar</b>' : ''}</span></span><span class="num ${o.amount < 0 ? '' : 'ok'}">${o.amount < 0 ? '−' : '+'}${fmt(o.abs)}</span></button>`;
}
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function dayLabel(d) {
  const t = new Date(); t.setHours(0, 0, 0, 0); const diff = Math.round((d - t) / 864e5);
  if (diff === 0) return 'Hoje'; if (diff === -1) return 'Ontem'; if (diff === 1) return 'Amanhã';
  return `${DIAS[d.getDay()][0].toUpperCase() + DIAS[d.getDay()].slice(1)}, ${d.getDate()} de ${MESL[d.getMonth()]}`;
}
function statusOf(m) {
  if (m.left < 0) return { c: 'bad', t: 'Atenção', d: `Faltam ${fmtR(-m.left)} para fechar o mês. Veja o que dá para adiar.` };
  if (m.crunch && m.crunch.k <= 3) return { c: 'warn', t: 'Fique de olho', d: `${mLong(m.crunch.i)} deve fechar ${fmtR(-m.crunch.net)} abaixo.` };
  return { c: 'ok', t: 'Tudo certo', d: 'Os próximos meses estão equilibrados.' };
}
function setupSteps() {
  return [
    ['Cadastrar uma conta', S.accounts.length > 0, 'acc'], ['Atualizar com seus bancos', !!(S.sync && S.sync.last), 'syncFlow'],
    ['Cadastrar seu cartão', S.cards.length > 0, 'card'], ['Criar uma meta', S.goals.length > 0, 'goal'], ['Definir limites de gasto', Object.keys(S.budgets).length > 0, 'budget'],
  ];
}
function bankCard() {
  const sy = S.sync || {}, w = sy.warn && sy.warn.length;
  return `<div class="card"><div class="row between wrapx"><div class="grow"><h3>🏦 Bancos</h3><p class="small muted">${sy.last ? 'Atualizado em ' + esc(sy.last.split('-').reverse().join('/')) : 'Traga contas, cartões e lançamentos automaticamente.'}</p></div><button class="btn sm" data-a="syncFlow">${sy.last ? 'Atualizar agora' : 'Conectar e atualizar'}</button></div>${w ? `<p class="small warn" style="margin-top:8px">⚠ ${sy.warn.length} conexão com aviso: ${esc(sy.warn[0])}</p>` : ''}</div>`;
}
function vHome(m) {
  const tp = tips(m)[0], st = statusOf(m), today0 = new Date(); today0.setHours(0, 0, 0, 0);
  const up = allOcc().filter(o => o.date >= today0 && o.i <= m.n + 1).slice(0, 6);
  const nm = S.settings.name ? `, ${esc(S.settings.name)}` : '';
  const daysLeft = dim(mYear(m.n), m.n % 12) - m.today.getDate() + 1, perDay = m.left > 0 ? m.left / Math.max(1, daysLeft) : 0;
  const steps = setupSteps(), done = steps.filter(x => x[1]).length, showSetup = !S.settings.hideSetup && done < steps.length;
  const sc = m.score, rc = sc >= 70 ? 'var(--ok)' : sc >= 40 ? 'var(--warn)' : 'var(--bad)';
  return `<div class="stack"><div><h1>Olá${nm}! 👋</h1><p class="muted">${m.today.getDate()} de ${mLong(m.n)}, ${mYear(m.n)}</p></div>
  <div class="card status ${st.c}"><div class="row between wrapx"><span class="pill ${st.c}">${st.c === 'ok' ? '✓' : '!'} ${st.t}</span><span class="small muted">${st.d}</span></div>
  <div class="hn">${fmt(m.left)}</div><div class="hl">ainda dá para gastar em ${mLong(m.n)}</div>
  <p class="small muted">${m.left > 0 ? `Cerca de <b>${fmtR(perDay)} por dia</b> até o fim do mês. ` : ''}É o saldo das suas contas hoje (${fmt(m.saldo)}) menos tudo que ainda vai sair neste mês.</p></div>
  ${(() => { const mc = monthCalc(m.n); return `<div class="card"><div class="row between"><h2>Faturas de ${mLong(m.n)}</h2><button class="btn sm sec" data-a="goto" data-v="cards">Ver cartões</button></div>${mc.cards.length ? `<div class="list" style="margin-top:6px">${mc.cards.map(({ c, v }) => `<button class="item" data-a="cdOpen" data-c="${c.id}"><span class="ico">💳</span><span class="grow"><span class="t">${esc(c.name)}</span><span class="sub" style="display:block">vence ${fdate(v.due)} · ${v.closed ? 'fechada' : 'aberta'}${v.pending ? ` · ${v.pending} pendente${v.pending > 1 ? 's' : ''}` : ''}</span></span><span class="num">${fmt(v.total)}</span></button>`).join('')}</div>` : '<div class="empty">Conecte seus bancos para ver as faturas aqui.<br><button class="btn sm" style="margin-top:12px" data-a="syncFlow">Conectar e atualizar</button></div>'}<div class="grid kp3" style="margin-top:12px"><div><div class="small muted">Entradas</div><b class="num ok">${fmt(mc.inc)}</b></div><div><div class="small muted">Cartões</div><b class="num">${fmt(mc.card)}</b></div><div><div class="small muted">Fixas e pontuais</div><b class="num">${fmt(mc.f + mc.p)}</b></div></div></div>`; })()}
  ${tp ? `<div class="card caramelo">${dog(m.mood, 'sm')}<div class="grow"><b class="small acc">CARAMELO DIZ</b><div class="t">${tp.title}</div><div class="small muted">${tp.body}</div><div class="row wrapx" style="margin-top:10px;gap:8px">${tp.act ? `<button type="button" class="btn sm" data-a="tipAct" data-i="0">${tp.act.l}</button>` : ''}<button type="button" class="btn sm sec" data-a="goto" data-v="tips">Ver todas as dicas</button></div></div></div>` : ''}
  ${showSetup ? `<div class="card"><div class="row between"><div><h3>Primeiros passos</h3><p class="small muted">${done} de ${steps.length} concluídos</p></div><button class="btn sm ghost" data-a="hideSetup" aria-label="Ocultar">Ocultar</button></div><div class="bar" style="margin:10px 0"><i style="width:${done / steps.length * 100}%"></i></div>
  <div class="list">${steps.map(([l, ok, a]) => `<button class="item ck ${ok ? 'done' : ''}" ${ok ? 'disabled' : `data-a="${a}"`}><span class="tick">${ok ? '✓' : ''}</span><span class="grow t">${l}</span>${ok ? '' : '<span class="muted">›</span>'}</button>`).join('')}</div></div>` : ''}
  <div class="grid kp3"><div class="card kpi"><div class="l">Na conta hoje</div><div class="v num">${fmt(m.saldo)}</div></div><div class="card kpi"><div class="l">Guardado e investido</div><div class="v num">${fmt(Math.max(m.invTotal, m.rs))}</div></div><div class="card kpi"><div class="l">Reserva de emergência</div><div class="v num">${m.rsMonths.toFixed(1).replace('.', ',')} <span class="small muted">${m.target ? `de ${m.mult} meses` : 'meses'}</span></div></div></div>
  <div class="grid g2"><div class="card"><div class="row between"><h2>Próximas contas</h2><button class="btn sm sec" data-a="goto" data-v="tx" data-sub="todos">Ver tudo</button></div>
  <div class="list" style="margin-top:6px">${up.length ? up.map(occRow).join('') : '<div class="empty">Nada agendado ainda.<br><button class="btn sm" style="margin-top:12px" data-a="newTx">+ Lançar agora</button></div>'}</div></div>
  <div class="stack">${bankCard()}<div class="card"><div class="row"><div class="ring" style="--p:${sc};--rc:${rc}"><div><b class="num" style="font-size:1.4rem">${sc}</b><span class="small muted">de 100</span></div></div><div class="grow"><h3>Saúde financeira</h3><p class="small muted">${sc >= 70 ? 'Muito bem! Continue assim.' : sc >= 40 ? 'Está no caminho. Veja as dicas para subir.' : 'Precisa de atenção. As dicas mostram por onde começar.'}</p></div></div></div></div></div>
  ${how('<b>Ainda dá para gastar</b> mostra o que sobra do seu saldo depois de pagar o que ainda vai cair neste mês. <b>Futuro</b> mostra os próximos 12 meses. <b>Planejar</b> simula compras e cuida da reserva e das metas. Toque no botão <b>Lançar</b> para registrar um gasto ou uma entrada.', 'Como funciona o app?')}</div>`;
}
const needsReview = o => !o.tx.rev && o.tx.at === 0 && (o.tx.cat === 'outros' || o.tx.cat === 'outras_in');
function vTx(m) {
  const i = m.n + UI.off, all = allOcc().filter(o => o.i === i), rv = all.filter(needsReview).length;
  const occ = all.filter(o => (UI.flt === 'all' || (UI.flt === 'review' ? needsReview(o) : (UI.flt === 'in') === o.amount > 0)) && (!UI.q || o.tx.desc.toLowerCase().includes(UI.q.toLowerCase())));
  const inn = sum(all.filter(o => o.amount > 0), o => o.amount), out = sum(all.filter(o => o.amount < 0), o => -o.amount);
  return `<div class="stack"><div class="row between"><h2>Todos do mês</h2><div class="row"><button class="btn sm sec" data-a="off" data-d="-1" aria-label="Mês anterior">‹</button><b style="min-width:116px;text-align:center">${mLong(i)} ${mYear(i)}</b><button class="btn sm sec" data-a="off" data-d="1" aria-label="Próximo mês">›</button></div></div>
  <div class="card sum3"><div><span class="small muted">Entrou</span><b class="num ok">${fmt(inn)}</b></div><div><span class="small muted">Saiu</span><b class="num">${fmt(out)}</b></div><div><span class="small muted">Sobra</span><b class="num ${inn - out < 0 ? 'bad' : 'ok'}">${fmt(inn - out)}</b></div></div>
  ${rv ? `<button class="card flat revbtn" data-a="flt" data-f="review">🏷️ <span class="grow"><b>${rv} lançamento${rv > 1 ? 's' : ''} para revisar</b><span class="small muted" style="display:block">Importados sem categoria certa. Toque para conferir.</span></span><span class="muted">›</span></button>` : ''}
  <div class="row wrapx"><div class="seg" style="flex:1 1 100%">${[['all', 'Todos'], ['in', 'Entradas'], ['out', 'Saídas']].map(([k, l]) => `<button type="button" data-a="flt" data-f="${k}" class="${UI.flt === k ? 'on' : ''}">${l}</button>`).join('')}</div><input id="q" style="flex:1 1 100%" placeholder="🔍 Buscar por nome…" value="${esc(UI.q)}" aria-label="Buscar"></div>
  ${UI.flt === 'review' ? '<p class="small muted">Mostrando só os que precisam de revisão. Abra cada um para escolher a categoria certa. <button class="chip" data-a="flt" data-f="all">Mostrar todos</button></p>' : ''}
  <div id="txlist">${txList(occ)}</div></div>`;
}
function txList(occ) {
  if (!occ.length) return '<div class="card empty">Nenhum lançamento aqui.<br><button class="btn sm" style="margin-top:12px" data-a="newTx">+ Lançar agora</button></div>';
  const g = new Map(); [...occ].sort((a, b) => b.date - a.date).forEach(o => { const k = ymd(o.date); (g.get(k) || g.set(k, []).get(k)).push(o); });
  return [...g.entries()].map(([k, items]) => { const d = parseYmd(k), tot = sum(items.filter(o => o.amount < 0), o => o.abs); return `<div class="dayh"><span>${dayLabel(d)}</span>${tot ? `<span class="muted small">−${fmt(tot)}</span>` : ''}</div><div class="card list" style="padding-block:4px">${items.map(occRow).join('')}</div>`; }).join('');
}
function vProj(m) {
  const mo = m.months[UI.k] || m.months[0], items = [...mo.items].sort((a, b) => b.abs - a.abs).slice(0, 8), r = reasonOf(mo);
  return `<div class="stack"><div><h1>Próximos 12 meses</h1><p class="muted">O que vai cair, o que vai sobrar. Toque num mês para ver os detalhes.</p>${how('Cada barra é um mês. A parte colorida mostra o que vai sair: azul são as contas fixas, laranja as parcelas e verde os gastos avulsos. O tracejado é o quanto entra. Quando a barra passa do tracejado, o mês fecha no vermelho (o nome do mês fica vermelho).')}</div>
  <div class="card"><div class="legend" style="margin-bottom:8px"><span><i style="background:var(--c1)"></i>Contas fixas</span><span><i style="background:var(--c2)"></i>Parcelas</span><span><i style="background:var(--c3)"></i>Avulsas</span><span>┅ Entradas</span></div>${barChart(m.months, UI.k)}</div>
  <div class="grid g2"><div class="card"><div class="row between"><h2>${mLong(mo.i)} ${mYear(mo.i)}</h2>${mo.net < 0 ? '<span class="pill bad">fecha abaixo</span>' : '<span class="pill ok">no azul</span>'}</div>
  <div class="grid" style="grid-template-columns:1fr 1fr;margin:10px 0"><div><div class="small muted">Entradas</div><div class="num ok">${fmt(mo.inc)}</div></div><div><div class="small muted">Saídas</div><div class="num">${fmt(mo.out)}</div></div><div><div class="small muted">Sobra do mês${UI.k === 0 ? ' (mês corrente)' : ''}</div><div class="num">${pillNet(mo.net)}</div></div><div><div class="small muted">Saldo projetado</div><div class="num ${mo.saldo < 0 ? 'bad' : ''}">${fmt(mo.saldo)}</div></div></div>
  ${mo.net < 0 && r ? `<p class="small warn">Pesa: “${esc(r)}”.</p>` : ''}<div class="list">${items.map(occRow).join('')}</div></div>
  <div class="stack"><div class="card"><h3>Saldo projetado na conta</h3><p class="small muted">Começando de ${fmt(m.saldo)} hoje e somando o que entra e sai.</p>${lineChart(m.months)}</div>
  <div class="card"><h3>Guardando a sobra</h3><p class="small muted" style="margin-top:4px">${(() => { const g0 = Math.max(m.invTotal, m.rs); const end = g0 + sum(m.months, x => Math.max(0, x.net)); return `Se você guardar toda a sobra positiva de cada mês, a partir dos ${fmtR(g0)} de hoje, ${mLong(m.months[11].i)} fecha com ${fmtR(end)}.`; })()}</p><p class="small muted" style="margin-top:8px">Estimativas ficam marcadas como estimativa. Projeção usa os valores e datas que se conhecem hoje.</p></div></div></div></div>`;
}
function simCalc(total, n, start, card) {
  const m = M, st = start + (card ? 1 : 0), per = n > 0 ? Math.floor(total / n) : total, base = m.months.map(x => x.net), pay = base.map(() => 0);
  for (let j = 0; j < n; j++) { const k = st + j; if (k >= 0 && k < 12) pay[k] += j === n - 1 ? total - per * (n - 1) : per; }
  const after = base.map((b, k) => b - pay[k]); let run = m.left, sa = [];
  after.forEach((a, k) => { if (k > 0) run += a; else run = m.left - pay[0]; sa.push(run); });
  const mi = after.indexOf(Math.min(...after));
  return { per, base, after, pay, minNet: Math.min(...after), minK: mi, minSaldo: Math.min(...sa), negK: after.map((a, k) => k).filter(k => after[k] < 0), st };
}
function simBest(total, n, card) {
  let best = null;
  for (let s = 0; s <= 10; s++) { const r = simCalc(total, n, s, card); if (r.minSaldo >= 0 && r.minNet >= 0) return { s, r, perfect: true }; if (!best || r.minNet > best.r.minNet) best = { s, r }; }
  return best;
}
function simResult() {
  const { total, n, start, card, desc } = UI.sim; if (total <= 0) return '<div class="empty">Digite o valor da compra e eu faço a conta em cima dos seus meses.</div>';
  const m = M, r = simCalc(total, n, start, card), st = r.st, nm = desc || 'a compra', bestAlt = simBest(total, n, card);
  const ok = r.minNet >= 0 && r.minSaldo >= 0, tight = r.minSaldo >= 0 && r.minNet < 0;
  const worst = m.months[r.minK];
  let verdict = ok ? `Cabe. A sobra mínima fica em ${fmtR(r.minNet)}, em ${mLong(worst.i)}.` : tight ? `Cabe usando o saldo, mas ${mLong(worst.i)} fecha ${fmtR(-r.minNet)} abaixo do mês.` : `Não cabe agora: em ${mLong(worst.i)} faltam ${fmtR(-r.minSaldo)} no saldo.`;
  let alt = '';
  if (!ok && bestAlt && bestAlt.s !== start) alt = bestAlt.perfect ? ` Começando em ${mLong(nowIdx() + bestAlt.s + (card ? 1 : 0))}, a conta fecha sem apertar.` : ` O melhor momento nos próximos meses é ${mLong(nowIdx() + bestAlt.s + (card ? 1 : 0))}, mas ainda aperta.`;
  const ends = allOcc().filter(o => o.n > 1 && o.k === o.n && o.i > m.n && o.i <= m.n + 11 && o.tx.type === 'out').sort((a, b) => a.i - b.i)[0];
  if (!ok && ends) alt += ` Em ${mLong(ends.i)} termina “${ends.tx.desc}” e libera ${fmtR(Math.floor(ends.tx.amount / ends.n))} por mês.`;
  if (n > 12 - st && st < 12) alt += ' Parte das parcelas passa do horizonte de 12 meses.';
  const avg = Math.round(sum(r.after.slice(st, Math.min(12, st + n))) / Math.max(1, Math.min(12, st + n) - st));
  return `<div class="row wrapx between"><div><div class="small muted">${n > 1 ? `${n}× de` : 'À vista'}</div><div class="num" style="font-size:1.7rem">${fmt(r.per)}</div></div><span class="pill ${ok ? 'ok' : tight ? 'warn' : 'bad'}">${ok ? 'cabe' : tight ? 'aperta' : 'não cabe'}</span><div><div class="small muted">Sobra média nos meses da compra</div><div class="num">${pillNet(avg)}</div></div></div>
  <div style="margin:12px 0 4px" class="legend"><span><i style="background:var(--s3)"></i>Sem a compra</span><span><i style="background:var(--acc)"></i>Com ${esc(nm)}</span><span><i style="background:var(--bad)"></i>Mês no vermelho</span></div>${netChart(r.base, r.after)}
  <div class="bubble" style="margin-top:12px"><b>CARAMELO DIZ</b>${verdict}${alt}</div>`;
}
function vSim() {
  const s = UI.sim;
  return `<div class="grid g2"><div class="card"><h2>Posso comprar agora ou é melhor esperar?</h2><p class="small muted">A simulação põe a compra em cima dos seus meses e mostra quanto sobra em cada um.</p>
  ${field('O que você quer comprar?', `<input id="s_desc" value="${esc(s.desc)}" placeholder="Ex.: Geladeira">`)}
  <div class="row"><div class="grow">${field('Valor total (R$)', `<input id="s_total" inputmode="decimal" placeholder="4.290,00" value="${s.total ? num2(s.total) : ''}">`)}</div><div class="grow">${field('Parcelas', `<input id="s_n" type="number" min="1" max="48" value="${s.n}">`)}</div></div>
  ${field('A primeira parcela cai em', `<select id="s_start">${monthOpts(s.start)}</select>`)}
  <label class="chk"><input type="checkbox" id="s_card" ${s.card ? 'checked' : ''}> É no cartão (a primeira parcela cai na fatura do mês seguinte)</label></div>
  <div class="card" id="simres">${simResult()}</div></div>`;
}
function vRes(m) {
  const mo = S.reserve.monthly || 0, tgt = m.target, falta = Math.max(0, tgt - m.rs), cells = m.mult;
  const goals = S.goals.map(g => { const mm = g.deadline ? Math.max(1, monthsLeft(g.deadline) + 0) : 0, need = g.deadline && g.target > g.saved ? Math.ceil((g.target - g.saved) / mm) : 0; return { g, need, mm }; });
  const planTot = mo + sum(goals, x => x.need), avail = Math.max(0, m.avgNet);
  const cut = planTot > avail ? planTot - avail : 0, topWant = Object.entries(m.catTotals).filter(([c]) => catOf(c).g === 'wants').sort((a, b) => b[1] - a[1])[0];
  return `<div class="stack"><div class="card"><div class="row between"><h2>Reserva de emergência</h2><span class="pill">${fmtR(mo)} por mês</span></div>
  ${how('Reserva de emergência é o dinheiro para imprevistos. A meta é guardar 3 meses das despesas essenciais (6 se sua renda varia). Cada quadradinho é um mês de reserva. Metas são sonhos com valor e prazo: o app calcula quanto guardar por mês.')}<p class="muted small" style="margin:4px 0 12px">${fmtR(m.rs)} guardados cobrem ${m.rsMonths.toFixed(1).replace('.', ',')} ${m.rsMonths === 1 ? 'mês' : 'meses'} de despesas essenciais (${fmtR(m.essential)}).</p>
  <div class="cells">${Array.from({ length: cells }, (_, j) => `<i><b style="transform:scaleX(${clamp(m.rsMonths - j, 0, 1)})"></b></i>`).join('')}</div>
  <p class="small muted" style="margin-top:10px">${falta > 0 ? (mo > 0 ? `No ritmo de ${fmtR(mo)} por mês, faltam ${Math.ceil(falta / mo)} meses para ${cells} meses de reserva (${fmtR(tgt)}).` : `Faltam ${fmtR(falta)} para ${cells} meses (${fmtR(tgt)}). Defina quanto guardar por mês.`) : 'Meta da reserva alcançada! 🎉'} ${S.settings.income === 'variable' ? 'Seis meses porque sua renda varia.' : 'Três meses é a sugestão inicial para renda fixa.'}</p>
  <div class="row wrapx" style="margin-top:12px"><button class="btn sm" data-a="aporte" data-k="res">Guardar dinheiro</button><button class="btn sm sec" data-a="resMonthly">Valor por mês</button></div></div>
  <div class="row between"><h2>Metas</h2><button class="btn sm" data-a="goal">+ Nova meta</button></div>
  ${goals.length ? `<div class="grid g2">${goals.map(({ g, need, mm }) => `<div class="card"><div class="row between"><h3>${esc(g.name)}</h3><button class="btn sm sec" data-a="goal" data-id="${g.id}">Editar</button></div><div class="num" style="margin:6px 0">${fmtR(g.saved)} <span class="muted small">de ${fmtR(g.target)}</span></div><div class="bar"><i style="width:${pct(g.saved, g.target)}%"></i></div>
  <p class="small muted" style="margin-top:8px">${g.saved >= g.target ? 'Meta batida! 🎉' : g.deadline ? `${fmtR(need)} por mês até ${mLong(idxOf(parseYmd(g.deadline + '-01')))}${need > avail && avail > 0 ? ' (acima da sua sobra média)' : ''}` : 'Sem prazo definido.'}</p><button class="btn sm sec" style="margin-top:8px" data-a="aporte" data-k="goal" data-id="${g.id}">Guardar</button></div>`).join('')}</div>` : '<div class="card empty">Nenhuma meta ainda. Viagem, celular, entrada da casa… escolha um nome, valor e prazo.</div>'}
  <div class="card flat"><h3>Plano do mês</h3><p class="small muted" style="margin-top:4px">Reserva + metas pedem ${fmtR(planTot)} por mês. Sua sobra média nos próximos 12 meses é ${fmtR(avail)}.</p>
  <p class="${cut ? 'warn' : 'ok'}" style="margin-top:6px">${cut ? `Faltam ${fmtR(cut)} por mês para caber tudo.${topWant ? ` ${catOf(topWant[0]).e} ${catOf(topWant[0]).n} levou ${fmtR(topWant[1])} neste mês; baixando ${fmtR(Math.min(cut, topWant[1]))} daí, o plano começa já.` : ''}` : planTot ? 'O plano cabe na sua sobra. 🐾' : 'Defina um valor para a reserva ou uma meta com prazo.'}</p></div></div>`;
}
function compare(amount, months) {
  const selic = S.settings.selic / 100, tr = S.settings.tr / 100, trm = Math.pow(1 + tr, 1 / 12) - 1;
  const pm = selic > 0.085 ? (1.005 * (1 + trm)) - 1 : (1 + 0.7 * (Math.pow(1 + selic, 1 / 12) - 1)) * (1 + trm) - 1;
  const days = months * 30, ir = days <= 180 ? .225 : days <= 360 ? .2 : days <= 720 ? .175 : .15;
  const cdi = selic - 0.001, yr = months / 12;
  return [
    { n: 'Poupança', d: '0,5% ao mês mais TR, sem imposto', v: amount * (Math.pow(1 + pm, months) - 1) },
    { n: 'CDB a 100% do CDI', d: `Acompanha o CDI, com ${(ir * 100).toString().replace('.', ',')}% de imposto`, v: amount * (Math.pow(1 + cdi, yr) - 1) * (1 - ir) },
    { n: 'Tesouro Selic', d: `Acompanha a Selic, taxa de 0,2% ao ano e ${(ir * 100).toString().replace('.', ',')}% de imposto`, v: (amount * (Math.pow(1 + selic, yr) - 1) - amount * 0.002 * yr) * (1 - ir) },
  ];
}
function vInv(m) {
  const put = sum(S.invest, i => i.put), tot = m.invTotal, big = [...S.invest].sort((a, b) => b.amount - a.amount)[0];
  if (!UI.inv.amount) UI.inv.amount = big ? big.amount : 1000000;
  return `<div class="stack"><div class="card"><div class="row between"><h2>Guardado e investido</h2><button class="btn sm" data-a="inv">+ Aplicação</button></div>
  <div class="num" style="font-size:2rem;margin:6px 0">${fmt(tot)}</div>${tot ? `<div class="small muted">Em ${S.invest.length} ${S.invest.length === 1 ? 'lugar' : 'lugares'} · você pôs ${fmtR(put)} · rendeu <span class="${tot - put >= 0 ? 'ok' : 'bad'}">${fmtR(tot - put)}</span></div>` : ''}
  <div class="list" style="margin-top:8px">${S.invest.length ? S.invest.map(i => `<button class="item" data-a="inv" data-id="${i.id}"><span class="ico">🏦</span><span class="grow"><span class="t">${esc(i.name)}</span><span class="sub" style="display:block">Resgata: ${esc(i.liq)} · rendeu ${fmtR(i.amount - i.put)}</span></span><span class="num">${fmt(i.amount)}</span></button>`).join('') : '<div class="empty">Adicione onde seu dinheiro está: poupança, CDB, caixinha, Tesouro…</div>'}</div>
  ${m.rs + sum(S.goals, g => g.saved) > tot && tot > 0 ? '<p class="small warn" style="margin-top:8px">Atenção: reserva + metas somam mais do que o investido. Confira os valores.</p>' : ''}</div>
  <div class="card"><h2>Onde render mais?</h2><p class="small muted">Compare tipos de aplicação lado a lado, com as taxas públicas. É uma comparação, não uma indicação: a escolha é sua.</p>
  <div class="row wrapx"><div class="grow">${field('Valor (R$)', `<input id="c_amount" inputmode="decimal" value="${num2(UI.inv.amount)}">`)}</div><div class="grow">${field('Daqui a', `<select id="c_months">${[3, 6, 12, 24, 36].map(x => `<option value="${x}" ${x === UI.inv.months ? 'selected' : ''}>${x} meses</option>`).join('')}</select>`)}</div></div>
  <div id="cmp">${cmpHtml()}</div></div></div>`;
}
function cmpHtml() {
  const r = compare(UI.inv.amount, UI.inv.months), mx = Math.max(...r.map(x => x.v), 1);
  return `<div class="stack" style="margin-top:12px">${r.map((x, j) => `<div><div class="row between"><div><b>${x.n}</b><div class="small muted">${x.d}</div></div><span class="num ok">+${fmtR(x.v)}</span></div><div class="bar" style="margin-top:6px"><i style="width:${x.v / mx * 100}%;background:${['var(--c1)', 'var(--c3)', 'var(--c4)'][j]}"></i></div></div>`).join('')}</div>
  <p class="small muted" style="margin-top:12px">Premissa: Selic a ${String(S.settings.selic).replace('.', ',')}% ao ano e TR a ${String(S.settings.tr).replace('.', ',')}% ao ano, com o imposto de renda já descontado. Rendimentos passados não garantem resultados futuros.</p>`;
}
function vOrc(m) {
  const rows = m.budgetRows;
  return `<div class="stack"><div class="card"><div class="row between"><div><h2>Orçamento do mês</h2><p class="small muted">${mLong(m.n)}: quanto você combinou gastar por categoria.</p></div><button class="btn sm" data-a="budget">Definir limites</button></div>
  ${rows.length ? `<div class="stack" style="margin-top:14px">${rows.map(b => { const p = pct(b.used, b.lim), c = catOf(b.c); return `<div><div class="row between"><span class="t">${c.e} ${c.n}</span><span class="small ${p > 100 ? 'bad' : 'muted'}">${fmtR(b.used)} de ${fmtR(b.lim)}</span></div><div class="bar ${p > 100 ? 'bad' : p > 85 ? 'warn' : 'ok'}" style="margin-top:6px"><i style="width:${Math.min(100, p)}%"></i></div></div>`; }).join('')}</div>` : '<div class="empty">Defina limites e eu aviso quando o mês sair do combinado.</div>'}</div></div>`;
}
/* ===== cartões, lançamentos e planilha ===== */
const segIdOf = tx => tx.seg || segFromCat(tx.cat);
const segColor = id => CPAL[Math.max(0, SEGS.findIndex(s => s.id === id)) % CPAL.length];
const curInv = c => invoiceMonth({ date: ymd(new Date()) }, c);
const monthNav = i => `<div class="row"><button class="btn sm sec" data-a="off" data-d="-1" aria-label="Mês anterior">‹</button><b style="min-width:116px;text-align:center">${mLong(i)} ${mYear(i)}</b><button class="btn sm sec" data-a="off" data-d="1" aria-label="Próximo mês">›</button></div>`;
function invFor(sel, i) {
  const cs = sel === 'all' ? S.cards : S.cards.filter(c => c.id === sel), invs = cs.map(c => cardInvoice(c.id, i));
  return { invs, items: invs.flatMap(v => v.items), total: sum(invs, v => v.total), adj: sum(invs, v => v.adj), closed: invs.length > 0 && invs.every(v => v.closed), open: invs.some(v => v.open), due: invs.length === 1 ? invs[0].due : null, charges: invs.flatMap(v => v.charges) };
}
function cardRow(o, showCard) {
  const tx = o.tx, sg = segOf(segIdOf(tx)), c = cardById(tx.card);
  const tags = [fdate(parseYmd(tx.date)), esc(sg.n), showCard && c ? esc(c.name) : '', o.n > 1 ? (tx.instT ? `parcela ${tx.instN + o.k - 1}/${tx.instT}` : `parcela ${o.k}/${o.n}`) : '', o.n > 1 && o.k > 1 ? '<b class="warn">prevista</b>' : '', tx.status === 'pending' ? 'pendente' : '', tx.segSrc === 'review' ? '<b class="warn">revisar</b>' : ''].filter(Boolean).join(' · ');
  return `<button class="item" data-a="editTx" data-id="${tx.id}"><span class="ico">${sg.e}</span><span class="grow"><span class="t">${esc(tx.merchant || tx.desc)}</span><span class="sub" style="display:block">${tags}</span></span><span class="num ${o.amount > 0 ? 'ok' : ''}">${o.amount > 0 ? '+' : ''}${fmt(o.abs)}</span></button>`;
}
function vCards() {
  if (!S.cards.length) return `<div class="stack"><h1>Cartões</h1><div class="card empty">Nenhum cartão ainda.<br>Conecte seus bancos para trazer as faturas, ou cadastre um cartão.<div class="row" style="justify-content:center;margin-top:14px;gap:8px"><button class="btn" data-a="syncFlow">Conectar e atualizar</button><button class="btn sec" data-a="card">+ Cartão</button></div></div></div>`;
  const cd = UI.cd; if (cd.card !== 'all' && !cardById(cd.card)) cd.card = 'all';
  const cs = cd.card === 'all' ? S.cards : [cardById(cd.card)], cur = Math.min(...cs.map(curInv)), sel = cd.i == null ? cur : cd.i, n = nowIdx();
  const v = invFor(cd.card, sel), prev = [1, 2, 3].map(k => invFor(cd.card, sel - k).total).filter(x => x > 0), avg = prev.length ? sum(prev) / prev.length : 0;
  const state = v.closed ? '✓ Fechada' : sel <= cur && v.open ? 'Aberta' : sel === cur ? 'Aberta' : 'Prevista';
  const c1 = cs.length === 1 ? cs[0] : null, used = c1 && c1.limit ? nextInvoice(c1).used : 0;
  const out = v.items.filter(o => o.amount < 0 || o.tx.type === 'in'), bySeg = {};
  v.items.forEach(o => { const k = segIdOf(o.tx); bySeg[k] = (bySeg[k] || 0) - o.amount; });
  const segRows = Object.entries(bySeg).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]);
  const strip = []; for (let i = n - 2; i <= n + 5; i++) strip.push([i, invFor(cd.card, i)]);
  let list;
  if (!out.length) list = '<div class="empty">Nenhuma compra nesta fatura ainda.</div>';
  else if (cd.grp === 'seg') list = segRows.map(([k, tot]) => { const sg = segOf(k); return `<div class="dayh"><span>${sg.e} ${esc(sg.n)}</span><span class="muted small">${fmt(tot)}</span></div><div class="card list" style="padding-block:4px">${out.filter(o => segIdOf(o.tx) === k).sort((a, b) => b.abs - a.abs).map(o => cardRow(o, cd.card === 'all')).join('')}</div>`; }).join('');
  else { const g = new Map(); [...out].sort((a, b) => parseYmd(b.tx.date) - parseYmd(a.tx.date)).forEach(o => { const k = o.tx.date; (g.get(k) || g.set(k, []).get(k)).push(o); }); list = [...g.entries()].map(([k, it]) => `<div class="dayh"><span>${dayLabel(parseYmd(k))}</span><span class="muted small">${fmt(sum(it, o => -o.amount))}</span></div><div class="card list" style="padding-block:4px">${it.map(o => cardRow(o, cd.card === 'all')).join('')}</div>`).join(''); }
  return `<div class="stack"><div class="row between"><h1>Cartões</h1><button class="btn sm sec" data-a="syncFlow">Atualizar</button></div>
  <div class="cdchips">${[["all", "Todos"], ...S.cards.map(c => [c.id, c.name])].map(([k, l]) => `<button class="chip ${cd.card === k ? 'on' : ''}" data-a="cdCard" data-c="${k}">${esc(l)}</button>`).join('')}</div>
  <div class="mstrip" role="tablist" aria-label="Faturas por mês">${strip.map(([i, x]) => `<button role="tab" aria-selected="${i === sel}" class="mchip ${i === sel ? 'on' : ''} ${i === cur ? 'cur' : ''}" data-a="cdInv" data-i="${i}"><span class="small">${MES[i % 12]}${i === cur ? ' ●' : x.closed ? ' ✓' : ''}</span><b class="num">${x.total ? fmt(x.total) : '–'}</b></button>`).join('')}</div>
  <div class="card"><div class="row between wrapx"><span class="pill ${v.closed ? 'ok' : sel === cur ? 'warn' : ''}">${state}</span><span class="small muted">${v.due ? `vence ${fdate(v.due)}${c1 && !v.closed ? ` · fecha dia ${c1.closeDay}` : ''}` : `${mLong(sel)} ${mYear(sel)}`}</span></div>
  <div class="hn">${fmt(v.total)}</div><div class="hl">${v.closed ? 'total da fatura (valor do banco)' : sel === cur ? 'até agora nesta fatura' : 'já previsto (parcelas e recorrentes)'}</div>
  ${avg > 0 && v.total > 0 ? `<p class="small ${v.total > avg * 1.1 ? 'warn' : 'muted'}">${Math.abs(Math.round((v.total / avg - 1) * 100)) < 3 ? 'Na média das 3 faturas anteriores.' : `${Math.abs(Math.round((v.total / avg - 1) * 100))}% ${v.total > avg ? 'acima' : 'abaixo'} da média das 3 anteriores (${fmtR(avg)}).`}</p>` : ''}
  ${v.closed && v.adj > 100 ? `<p class="small muted">Inclui ${fmtR(v.adj)} de encargos e ajustes (juros, IOF, anuidade) que não aparecem como compras.</p>` : ''}
  ${c1 && c1.limit ? `<div class="bar ${pct(used, c1.limit) > 80 ? 'bad' : pct(used, c1.limit) > 60 ? 'warn' : ''}" style="margin-top:10px"><i style="width:${clamp(pct(used, c1.limit), 0, 100)}%"></i></div><p class="small muted">Limite usado: ${fmtR(used)} de ${fmtR(c1.limit)} (${pct(used, c1.limit)}%)</p>` : ''}</div>
  ${segRows.length ? `<div class="card"><h3>Por segmento</h3><div class="row wrapx">${donut(segRows.slice(0, 8).map(([k, x]) => ({ v: x, c: segColor(k) })), [fmtR(v.total), 'na fatura'])}<div class="grow list">${segRows.slice(0, 8).map(([k, x]) => `<div><i style="flex:0 0 10px;height:10px;border-radius:3px;background:${segColor(k)}"></i><span class="grow small">${segOf(k).e} ${esc(segOf(k).n)}</span><span class="num small">${fmt(x)}</span></div>`).join('')}</div></div></div>` : ''}
  <div class="row between"><h2>Compras</h2><div class="seg" style="min-width:190px">${[['date', 'Por data'], ['seg', 'Por segmento']].map(([k, l]) => `<button type="button" data-a="cdGrp" data-g="${k}" class="${cd.grp === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
  ${list}<p class="small muted">Toque numa compra para trocar o segmento. Compras “prevista” são parcelas futuras; “pendente” ainda não foi confirmada pelo banco.</p></div>`;
}
/* lançamentos: entradas, fixas, pontuais, todos */
function vLanc(m) {
  const tabs = [['ent', 'Entradas'], ['fix', 'Fixas'], ['pont', 'Pontuais'], ['todos', 'Todos']], t = UI.sub.lanc, i = m.n + UI.off;
  let body;
  if (t === 'todos') return `<div class="stack"><h1>Lançamentos</h1>${lancTabs(tabs, t)}${vTx(m)}</div>`;
  if (t === 'fix') {
    const fx = S.tx.filter(x => x.recurring === 'monthly').sort((a, b) => (a.type === 'in' ? 0 : 1) - (b.type === 'in' ? 0 : 1) || parseYmd(a.date).getDate() - parseYmd(b.date).getDate());
    const tot = sum(fx.filter(x => x.type === 'out' && !x.paused), x => x.amount);
    body = `<div class="row between"><div><b class="num">${fmt(tot)}</b><div class="small muted">em despesas fixas por mês</div></div><button class="btn sm" data-a="newKind" data-k="fix">+ Fixa</button></div>
    <div class="card list" style="padding-block:4px">${fx.length ? fx.map(x => { const c = x.type === 'in' ? catOf(x.cat) : segOf(segIdOf(x)); return `<div class="item2" ${x.paused ? 'style="opacity:.55"' : ''}><button class="item grow" data-a="editTx" data-id="${x.id}"><span class="ico">${c.e}</span><span class="grow"><span class="t">${esc(x.desc)}</span><span class="sub" style="display:block">dia ${parseYmd(x.date).getDate()} · ${x.type === 'in' ? 'entrada' : esc(c.n)}${x.card ? ' · no cartão' : ''}${x.paused ? ' · pausada' : ''}</span></span><span class="num ${x.type === 'in' ? 'ok' : ''}">${x.type === 'in' ? '+' : ''}${fmt(x.amount)}</span></button><button class="btn sm sec" data-a="pauseFix" data-id="${x.id}">${x.paused ? 'Ativar' : 'Pausar'}</button></div>`; }).join('') : '<div class="empty">Aluguel, internet, assinaturas, salário…<br>Cadastre o que se repete todo mês.</div>'}</div>`;
  } else {
    const ent = t === 'ent', occ = allOcc().filter(o => o.i === i && (ent ? o.amount > 0 : o.amount < 0 && !o.tx.card && o.tx.recurring !== 'monthly' && o.n <= 1));
    const tot = sum(occ, o => o.abs);
    body = `<div class="row between wrapx">${monthNav(i)}<button class="btn sm" data-a="newKind" data-k="${ent ? 'in' : 'out'}">+ ${ent ? 'Entrada' : 'Pontual'}</button></div>
    <div class="card"><div class="small muted">${ent ? 'Entrou' : 'Gastos avulsos'} em ${mLong(i)}</div><div class="hn ${ent ? 'ok' : ''}">${fmt(tot)}</div>${ent ? '' : '<p class="small muted">Fora do cartão: Pix, dinheiro, débito, boletos. Compras no cartão ficam na aba Cartões.</p>'}</div>${txList(occ)}`;
  }
  return `<div class="stack"><h1>Lançamentos</h1>${lancTabs(tabs, t)}${body}</div>`;
}
const lancTabs = (tabs, t) => `<div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${t === k ? 'on' : ''}" data-a="sub" data-g="lanc" data-s="${k}">${l}</button>`).join('')}</div>`;
/* planilha */
let SHEET = [], SCOLS = [];
function monthCalc(i) {
  const occ = allOcc().filter(o => o.i === i), ins = occ.filter(o => o.amount > 0 && !o.tx.card), cards = S.cards.map(c => ({ c, v: cardInvoice(c.id, i) }));
  const nc = occ.filter(o => !o.tx.card && o.amount < 0), fix = nc.filter(o => o.tx.recurring === 'monthly'), pont = nc.filter(o => o.tx.recurring !== 'monthly');
  const inc = sum(ins, o => o.amount), card = sum(cards, x => x.v.total), f = sum(fix, o => o.abs), p = sum(pont, o => o.abs);
  return { i, ins, cards, fix, pont, inc, card, f, p, net: inc - card - f - p };
}
function sheetRows(m) {
  const n = m.n, cols = Array.from({ length: 13 }, (_, k) => n - 1 + k), mc = cols.map(monthCalc), rows = [];
  const group = (label, key, pick) => { const ks = new Map(); mc.forEach(x => pick(x).forEach(o => { if (!ks.has(key(o))) ks.set(key(o), o.tx.desc); })); rows.push({ h: label }); [...ks.entries()].forEach(([k, name]) => rows.push({ label: name, get: j => { const it = pick(mc[j]).filter(o => key(o) === k); return { v: sum(it, o => o.abs), items: it }; } })); return ks.size; };
  const nIn = group('Entradas', o => 'i|' + o.tx.desc.toLowerCase().trim(), x => x.ins);
  rows.push({ label: 'Total de entradas', tot: true, get: j => ({ v: mc[j].inc }) });
  rows.push({ h: 'Cartões (fatura que vence no mês)' });
  S.cards.forEach((c, ci) => rows.push({ label: c.name, get: j => { const x = mc[j].cards[ci].v; return { v: x.total, items: x.items }; } }));
  group('Despesas fixas', o => 'f|' + o.tx.id, x => x.fix);
  rows.push({ h: 'Pontuais' }); rows.push({ label: 'Gastos avulsos (Pix, dinheiro, boletos…)', get: j => ({ v: mc[j].p, items: mc[j].pont }) });
  rows.push({ label: 'Total de saídas', tot: true, get: j => ({ v: mc[j].card + mc[j].f + mc[j].p }) });
  rows.push({ label: 'Saldo do mês', tot: true, sg: true, get: j => ({ v: mc[j].net }) });
  let acc = m.left; const accs = mc.map((x, j) => (j === 0 ? null : (j === 1 ? (acc = m.left) : (acc += x.net)))); rows.push({ label: 'Saldo acumulado na conta', tot: true, sg: true, get: j => ({ v: accs[j] }) });
  SHEET = rows; SCOLS = cols; return { rows, cols, nIn };
}
function vSheet(m) {
  const { rows, cols } = sheetRows(m), n = m.n;
  const head = `<tr><th class="sticky"></th>${cols.map(i => `<th class="${i === n ? 'cur' : ''}">${MES[i % 12]}/${String(mYear(i)).slice(2)}</th>`).join('')}</tr>`;
  const body = rows.map((r, ri) => r.h ? `<tr class="gh"><th class="sticky" colspan="${cols.length + 1}">${r.h}</th></tr>` : `<tr class="${r.tot ? 'tt' : ''}"><th class="sticky">${esc(r.label)}</th>${cols.map((i, j) => { const x = r.get(j), v = x.v; if (v == null) return `<td class="${i === n ? 'cur' : ''}">—</td>`; const cls = `${i === n ? 'cur' : ''} ${i > n ? 'fut' : ''} ${r.sg && v < 0 ? 'bad' : ''}`, txt = v === 0 ? '–' : fmt(v); return x.items && x.items.length ? `<td class="${cls}"><button data-a="cell" data-r="${ri}" data-c="${j}">${txt}</button></td>` : `<td class="${cls}">${txt}</td>`; }).join('')}</tr>`).join('');
  return `<div class="stack"><div class="row between wrapx"><div><h1>Planilha</h1><p class="muted small">O mês a mês de tudo: o que entra, as faturas e as despesas. Toque num valor para ver o que tem dentro.</p></div><button class="btn sm sec" data-a="exportSheet">Exportar CSV</button></div>
  <div class="card" style="padding:0"><div class="sheetwrap"><table class="sheet-t"><thead>${head}</thead><tbody>${body}</tbody></table></div></div>
  <p class="small muted">Valores em itálico são previstos. As faturas entram no mês em que vencem. O saldo acumulado parte do saldo atual das suas contas.</p></div>`;
}
function cardTips(m) {
  const t = [];
  S.cards.forEach(c => {
    const cur = curInv(c), v = cardInvoice(c.id, cur), prev = [1, 2, 3].map(k => cardInvoice(c.id, cur - k).total).filter(x => x > 0), avg = prev.length ? sum(prev) / prev.length : 0;
    if (avg > 0 && v.total > avg * 1.2) t.push({ p: 70, lvl: 'warn', title: `Fatura do ${c.name} está ${Math.round((v.total / avg - 1) * 100)}% acima da média`, body: `Já são ${fmtR(v.total)} contra uma média de ${fmtR(avg)}. Veja por segmento onde pesou.`, act: { l: 'Ver fatura', a: 'cdOpen', d: { c: c.id } } });
    if (c.limit) { const u = nextInvoice(c).used; if (pct(u, c.limit) > 80) t.push({ p: 72, lvl: 'bad', title: `Limite do ${c.name} em ${pct(u, c.limit)}%`, body: `Você usou ${fmtR(u)} de ${fmtR(c.limit)}. Perto do limite, qualquer imprevisto vira rotativo.`, act: { l: 'Ver fatura', a: 'cdOpen', d: { c: c.id } } }); }
    const pv = cardInvoice(c.id, cur - 1), sc = {}, sp = {}; v.items.forEach(o => { sc[segIdOf(o.tx)] = (sc[segIdOf(o.tx)] || 0) - o.amount; }); pv.items.forEach(o => { sp[segIdOf(o.tx)] = (sp[segIdOf(o.tx)] || 0) - o.amount; });
    const gr = Object.keys(sc).filter(k => k !== 'outros').map(k => [k, sc[k] - (sp[k] || 0)]).sort((a, b) => b[1] - a[1])[0];
    if (gr && gr[1] >= 15000 && (sp[gr[0]] || 0) > 0 && sc[gr[0]] > sp[gr[0]] * 1.3) t.push({ p: 48, lvl: 'info', title: `${segOf(gr[0]).e} ${segOf(gr[0]).n} subiu no ${c.name}`, body: `Foram ${fmtR(sc[gr[0]])} nesta fatura contra ${fmtR(sp[gr[0]])} na anterior.`, act: { l: 'Ver fatura', a: 'cdOpen', d: { c: c.id } } });
  });
  const par = sum(allOcc().filter(o => o.tx.card && o.n > 1 && o.k > 1 && o.i === m.n + 1), o => o.abs);
  if (m.income > 0 && par > m.income * .25) t.push({ p: 62, lvl: 'warn', title: `Parcelas do cartão pesam ${pct(par, m.income)}% da renda`, body: `Só de parcelas já previstas, o mês que vem tem ${fmtR(par)} de fatura comprometida. Evite parcelar mais por enquanto.` });
  const rv = S.tx.filter(x => x.card && x.segSrc === 'review').length;
  if (rv) t.push({ p: 46, lvl: 'info', title: `${rv} compra${rv > 1 ? 's' : ''} do cartão sem segmento`, body: 'Escolha o segmento certo uma vez e eu aplico a todas as compras da mesma loja.', act: { l: 'Revisar', a: 'cdReview' } });
  return t;
}

function vPlan(m) {
  const tabs = [['sim', 'Simular compra'], ['res', 'Reserva e metas'], ['inv', 'Investir'], ['orc', 'Orçamento']], t = UI.sub.plan;
  return `<div class="stack"><h1>Planejar</h1><div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${t === k ? 'on' : ''}" data-a="sub" data-g="plan" data-s="${k}">${l}</button>`).join('')}</div>${t === 'sim' ? vSim() : t === 'res' ? vRes(m) : t === 'inv' ? vInv(m) : vOrc(m)}</div>`;
}
/* chat do Caramelo */
function answer(q) {
  const m = M, s = q.toLowerCase(), has = r => r.test(s);
  const mi = MESL.findIndex(x => s.includes(x));
  if (mi >= 0) { const mo = m.months.find(x => x.i % 12 === mi); if (mo) return `${mLong(mo.i)}: entram ${fmtR(mo.inc)}, saem ${fmtR(mo.out)} e o mês ${mo.net >= 0 ? 'sobra' : 'fecha abaixo em'} ${fmtR(Math.abs(mo.net))}. Saldo projetado: ${fmtR(mo.saldo)}.${mo.net < 0 && reasonOf(mo) ? ` Pesa: ${reasonOf(mo)}.` : ''}`; }
  if (has(/posso|comprar|compra|parcel|\d+ ?x\b/) && s.match(/\d/)) {
    const nums = [...s.matchAll(/\d[\d.,]*/g)].map(x => x[0]), xm = s.match(/(\d{1,2}) ?x/), n = xm ? +xm[1] : 1;
    const val = nums.map(parseMoney).filter(v => v > 0 && !(xm && v === n * 100)).sort((a, b) => b - a)[0];
    if (val) { const r = simCalc(val, n, 0, false); return `Comprando ${fmtR(val)}${n > 1 ? ` em ${n}×` : ' à vista'} agora: ${r.minNet >= 0 && r.minSaldo >= 0 ? `cabe, a sobra mínima fica em ${fmtR(r.minNet)}` : r.minSaldo >= 0 ? `aperta, ${mLong(m.months[r.minK].i)} fecha ${fmtR(-r.minNet)} abaixo` : `não cabe, em ${mLong(m.months[r.minK].i)} faltam ${fmtR(-r.minSaldo)}`}. Abra Planejar > Simular para ver mês a mês.`; }
  }
  if (has(/sobr|quanto (tenho|sobra)|resta/)) return `Hoje você tem ${fmtR(m.saldo)} na conta. Depois de tudo que ainda vai cair em ${mLong(m.n)}, sobram ${fmtR(m.left)}. O mês corrente fecha ${m.m0.net >= 0 ? 'com' : 'abaixo em'} ${fmtR(Math.abs(m.m0.net))} (${Math.round(m.rate * 100)}% da renda).`;
  if (has(/reserva|emerg/)) return `Sua reserva é de ${fmtR(m.rs)}, ${m.rsMonths.toFixed(1).replace('.', ',')} meses de despesas essenciais. O ideal para o seu perfil é ${m.mult} meses (${fmtR(m.target)}).${m.target > m.rs ? ` Faltam ${fmtR(m.target - m.rs)}.` : ' Você já chegou lá!'}`;
  if (has(/meta|sonho|viagem/)) return S.goals.length ? S.goals.map(g => `• ${g.name}: ${fmtR(g.saved)} de ${fmtR(g.target)} (${pct(g.saved, g.target)}%)`).join('\n') : 'Você ainda não tem metas. Crie uma em Planejar > Reserva e metas.';
  if (has(/cart|fatura/)) return S.cards.length ? S.cards.map(c => { const f = nextInvoice(c); return `• ${c.name}: próxima fatura ${fmtR(f.total)}, vence dia ${c.dueDay}.`; }).join('\n') : 'Você ainda não cadastrou cartões. Vá em Mais > Contas e cartões.';
  if (has(/assin|stream|netflix/)) return m.subs.length ? `Você tem ${m.subs.length} assinaturas, somando ${fmtR(sum(m.subs, o => o.abs))} por mês (${fmtR(sum(m.subs, o => o.abs) * 12)} por ano): ${m.subs.map(o => o.tx.desc).join(', ')}.` : 'Não achei lançamentos na categoria Assinaturas neste mês.';
  if (has(/gast|categoria|onde|foi o dinheiro/)) { const top = Object.entries(m.catTotals).sort((a, b) => b[1] - a[1]).slice(0, 4); return top.length ? `Neste mês o dinheiro vai principalmente para:\n${top.map(([c, v]) => `• ${catOf(c).e} ${catOf(c).n}: ${fmtR(v)} (${pct(v, m.income || m.m0.out)}%)`).join('\n')}` : 'Ainda não há saídas neste mês.'; }
  if (has(/invest|rend|poupan|cdb|tesouro/)) { const r = compare(UI.inv.amount || 1000000, 12); return `Em 12 meses, ${fmtR(UI.inv.amount || 1000000)} renderiam cerca de ${r.map(x => `${fmtR(x.v)} (${x.n})`).join(', ')}. É só comparação, não indicação de produto.`; }
  if (has(/dica|melhor|economi|ajud|o que (fazer|faço)/)) { const t = tips(m).slice(0, 3); return t.map(x => `• ${x.title}. ${x.body}`).join('\n'); }
  if (has(/oi|ol[aá]|bom dia|boa/)) return 'Au au! 🐶 Pergunte quanto sobra, como está a reserva, se dá para comprar algo, ou peça uma dica.';
  return 'Ainda aprendo truques! 🐾 Tente: “quanto sobra?”, “posso comprar 3000 em 10x?”, “como está janeiro?”, “minha reserva”, “assinaturas” ou “me dá uma dica”.';
}
function nextInvoice(c) {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  let i = nowIdx(); if (dateOf(i, c.dueDay) < now) i++;
  const items = allOcc().filter(o => o.tx.card === c.id && o.i === i && o.amount < 0);
  const used = sum(allOcc().filter(o => o.tx.card === c.id && o.amount < 0 && o.date >= now), o => o.abs);
  return { i, items, total: sum(items, o => o.abs), used };
}
function vTips(m) {
  const t = tips(m);
  return `<div class="stack"><div class="card hero">${dog(UI.thinking ? 'thinking' : m.mood, 'lg')}<div class="grow"><h1>Caramelo</h1><p class="muted">Faz a conta com você e dá dicas para melhorar o seu financeiro. Toque em mim! 🐾</p></div></div>
  <div class="grid g2"><div class="stack"><h2>Dicas para você</h2>${t.map((x, j) => `<div class="card tip ${x.lvl}"><h3>${x.title}</h3><p class="small muted">${x.body}</p>${x.act ? `<button class="btn sm sec" style="margin-top:10px" data-a="tipAct" data-i="${j}">${x.act.l}</button>` : ''}</div>`).join('')}</div>
  <div class="card" style="align-self:start"><h2>Pergunte ao Caramelo</h2><p class="small muted">Respostas calculadas aqui no seu aparelho, com os seus números.</p>
  <div class="chat" id="chat" style="margin-top:10px">${UI.chat.length ? UI.chat.map(c => `<div class="msg ${c.r}">${esc(c.t)}</div>`).join('') : '<div class="msg c">Au! O que você quer saber?</div>'}</div>
  <div class="row wrapx" style="margin:10px 0;gap:6px">${['Quanto sobra?', 'Minha reserva', 'Posso comprar 3000 em 10x?', 'Assinaturas', 'Onde gastei mais?', 'Me dá uma dica'].map(q => `<button class="chip" data-a="ask" data-q="${esc(q)}">${q}</button>`).join('')}</div>
  <div class="row"><input id="askin" placeholder="Digite sua pergunta…" aria-label="Pergunta"><button class="btn" data-a="askgo" aria-label="Enviar">Enviar</button></div></div></div></div>`;
}
function vRep(m) {
  const i = m.n + UI.off, items = allOcc().filter(o => o.i === i && o.amount < 0), by = {};
  items.forEach(o => { by[o.tx.cat] = (by[o.tx.cat] || 0) + o.abs; });
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), tot = sum(rows, r => r[1]);
  const hist = [-3, -2, -1, 0].map(d => { const ii = m.n + d, its = allOcc().filter(o => o.i === ii); return { i: ii, out: sum(its.filter(o => o.amount < 0), o => o.abs), inc: sum(its.filter(o => o.amount > 0), o => o.abs) }; });
  const hm = Math.max(1, ...hist.map(h => Math.max(h.out, h.inc)));
  return `<div class="stack"><div class="row between"><h2>Relatório de gastos</h2><div class="row"><button class="btn sm sec" data-a="off" data-d="-1">‹</button><b style="min-width:110px;text-align:center">${mLong(i)} ${mYear(i)}</b><button class="btn sm sec" data-a="off" data-d="1">›</button></div></div>
  <div class="grid g2"><div class="card"><div class="row wrapx">${donut(rows.slice(0, 8).map(([c, v]) => ({ v, c: catColor(c) })), [fmtR(tot), 'em saídas'])}<div class="grow list">${rows.length ? rows.slice(0, 8).map(([c, v]) => `<div style="padding:6px 0"><i style="width:10px;height:10px;border-radius:3px;background:${catColor(c)}"></i><span class="grow small">${catOf(c).e} ${catOf(c).n}</span><span class="small num">${fmtR(v)}</span></div>`).join('') : '<div class="empty">Sem saídas neste mês.</div>'}</div></div></div>
  <div class="card"><h3>Entradas × saídas, últimos meses</h3><div style="display:flex;gap:12px;align-items:flex-end;height:150px;margin-top:14px">${hist.map(h => `<div style="flex:1;text-align:center"><div style="display:flex;gap:4px;align-items:flex-end;height:120px;justify-content:center"><div title="Entradas" style="width:42%;height:${Math.max(3, h.inc / hm * 120)}px;background:var(--ok);border-radius:6px"></div><div title="Saídas" style="width:42%;height:${Math.max(3, h.out / hm * 120)}px;background:var(--c2);border-radius:6px"></div></div><div class="small muted" style="margin-top:6px">${mLabel(h.i)}</div></div>`).join('')}</div><div class="legend" style="margin-top:8px"><span><i style="background:var(--ok)"></i>Entradas</span><span><i style="background:var(--c2)"></i>Saídas</span></div></div></div>
  <p class="small muted">Os relatórios usam o mês em que o dinheiro sai da conta (no cartão, o mês do vencimento da fatura).</p></div>`;
}
function vAcc(m) {
  return `<div class="stack"><div class="card"><div class="row between"><h2>Contas</h2><button class="btn sm" data-a="acc">+ Conta</button></div><div class="list">${S.accounts.length ? S.accounts.map(a => `<button class="item" data-a="acc" data-id="${a.id}"><span class="ico">🏦</span><span class="grow t">${esc(a.name)}</span><span class="num">${fmt(accBalance(a))}</span></button>`).join('') : '<div class="empty">Cadastre uma conta para começar.</div>'}</div></div>
  <div class="card"><div class="row between"><h2>Cartões</h2><button class="btn sm" data-a="card">+ Cartão</button></div><div class="list">${S.cards.length ? S.cards.map(c => { const f = nextInvoice(c); return `<button class="item" data-a="card" data-id="${c.id}"><span class="ico">💳</span><span class="grow"><span class="t">${esc(c.name)}</span><span class="sub" style="display:block">Fecha dia ${c.closeDay} · vence dia ${c.dueDay} · fatura de ${mLong(f.i)}${c.limit ? ` · limite usado ${pct(f.used, c.limit)}%` : ''}</span></span><span class="num">${fmt(f.total)}</span></button>`; }).join('') : '<div class="empty">Cadastre seus cartões para ver as faturas e parcelas.</div>'}</div></div></div>`;
}
function vData() {
  return `<div class="stack"><div class="card"><h2>Importar extrato</h2><p class="small muted">Envie um extrato em CSV ou OFX. Eu leio data, descrição e valor, sugiro a categoria e você revisa depois.</p>
  <input type="file" id="impf" accept=".csv,.ofx,.txt,.json" style="margin-top:12px"><p class="small muted" style="margin-top:8px">CSV: colunas data, descrição, valor (valores negativos são saídas). Também aceita backup .json do Caramelo.</p></div>
  <div class="card"><h2>Importar a sua planilha</h2><p class="small muted">Tem uma planilha de despesas fixas, entradas ou gastos? Salve como CSV (Arquivo › Fazer download › CSV no Google Planilhas, ou Salvar como CSV no Excel), envie aqui e escolha o que é cada coluna.</p><button class="btn sec" style="margin-top:12px" data-a="impSheet">Escolher planilha (.csv)</button></div>
  <div class="card"><h2>Seus dados</h2><p class="small muted">Tudo fica só neste aparelho. Nada é enviado a nenhum servidor.</p><div class="row wrapx" style="margin-top:12px"><button class="btn sec" data-a="exportJson">Baixar backup (.json)</button><button class="btn sec" data-a="exportCsv">Exportar lançamentos (.csv)</button></div>
  <hr><div class="row wrapx"><button class="btn ghost" data-a="demo">Carregar dados de exemplo</button><button class="btn danger" data-a="wipe">Apagar tudo</button></div></div></div>`;
}
function vSet() {
  const s = S.settings;
  return `<div class="stack"><div class="card"><h2>Ajustes</h2><form id="setf">${field('Como posso te chamar?', `<input name="name" value="${esc(s.name)}">`)}${field('Tipo de renda', `<select name="income"><option value="fixed" ${s.income === 'fixed' ? 'selected' : ''}>Fixa (CLT, servidor, aposentadoria)</option><option value="variable" ${s.income === 'variable' ? 'selected' : ''}>Variável (autônomo, PJ, comissão)</option></select>`)}
  ${field('Tema', `<select name="theme">${[['auto', 'Automático'], ['dark', 'Escuro'], ['light', 'Claro']].map(([k, l]) => `<option value="${k}" ${s.theme === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
  <div class="row"><div class="grow">${field('Selic (% ao ano)', `<input name="selic" inputmode="decimal" value="${String(s.selic).replace('.', ',')}">`)}</div><div class="grow">${field('TR (% ao ano)', `<input name="tr" inputmode="decimal" value="${String(s.tr).replace('.', ',')}">`)}</div></div>
  <button class="btn" style="margin-top:16px">Salvar ajustes</button></form></div>
  <div class="card"><h2>Conexão com os bancos</h2><p class="small muted">Busca contas, cartões, parcelas e investimentos pelo seu servidor (Meu Pluggy). Só funciona no endereço do seu app (Vercel).</p>
  <div class="row wrapx" style="margin-top:12px"><button type="button" class="btn" data-a="syncFlow">Atualizar agora</button><button type="button" class="btn ghost" data-a="syncOut">Sair da conexão</button></div>
  <p class="small muted" style="margin-top:10px">${S.sync && S.sync.last ? 'Última atualização: ' + esc(S.sync.last.split('-').reverse().join('/')) : 'Ainda não atualizado.'}</p></div>
  <div class="card"><h2>Nuvem e WhatsApp</h2><p class="small muted">Guarda uma cópia dos seus dados no seu servidor, protegida pela sua senha. É o que permite o Caramelo responder no WhatsApp e lançar o que você mandar por lá. Veja o passo a passo em <b>server/WHATSAPP.md</b>.</p>
  <div class="row wrapx" style="margin-top:12px">${s.cloud ? '<button type="button" class="btn ghost" data-a="cloudOff">Desligar</button><button type="button" class="btn sec" data-a="cloudOn">Sincronizar agora</button>' : '<button type="button" class="btn" data-a="cloudOn">Ativar nuvem</button>'}</div>
  <p class="small muted" style="margin-top:10px">${s.cloud ? (s.cloudAt ? 'Última cópia: ' + new Date(s.cloudAt).toLocaleString('pt-BR') : 'Ativada.') : 'Desativada: tudo fica só neste aparelho.'}</p></div>
  <div class="card"><h2>Como calculamos</h2><div class="stack small muted"><p><b class="tx">Sobra do mês</b> = entradas − saídas do mês, no mês em que o dinheiro sai da conta.</p><p>Cartão de crédito: a compra ou parcela entra no mês em que a fatura vence. Compras depois do fechamento vão para a fatura seguinte.</p><p>Parcelas entram com o valor de cada parcela, nunca o total de novo. Guardar na reserva não é gasto, só muda o dinheiro de lugar.</p><p>Os valores ficam em centavos inteiros, sem arredondamento de ponto flutuante. As dicas e respostas são calculadas por regras no seu aparelho; o Caramelo não é consultor financeiro nem indica produtos, e nenhum resultado é garantido.</p></div></div></div>`;
}
function vMore(m) {
  const tabs = [['proj', 'Futuro'], ['plan', 'Planejar'], ['rep', 'Relatórios'], ['acc', 'Contas e cartões'], ['data', 'Importar e backup'], ['set', 'Ajustes']], t = UI.sub.more;
  return `<div class="stack"><h1>Mais</h1><div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${t === k ? 'on' : ''}" data-a="sub" data-g="more" data-s="${k}">${l}</button>`).join('')}</div>${t === 'proj' ? vProj(m) : t === 'plan' ? vPlan(m) : t === 'rep' ? vRep(m) : t === 'acc' ? vAcc(m) : t === 'data' ? vData() : vSet()}</div>`;
}

/* ===== dados de exemplo ===== */
function loadDemo() {
  const d = new Date(), y = d.getFullYear(), m0 = d.getMonth(), n0 = nowIdx(), base = n0 - 3, bd = day => ymd(dateOf(base, day)), at = Date.now() - 1e7;
  const ac = uid(), c1 = uid(), c2 = uid(), T = (o) => S.tx.push({ id: uid(), type: 'out', installments: 1, recurring: 'none', est: false, acc: ac, card: null, at, ...o });
  const keep = S.settings.name; S = DEF(); S.settings.name = keep; S.settings.onboarded = true;
  S.accounts = [{ id: ac, name: 'Banco Azul · Conta Corrente', initial: 482100, since: Date.now() }];
  S.cards = [{ id: c1, name: 'Banco Azul · Visa Gold', closeDay: 5, dueDay: 12, limit: 1200000 }, { id: c2, name: 'Banco Verde · Mastercard', closeDay: 20, dueDay: 27, limit: 600000 }];
  // fixas e entradas
  T({ type: 'in', desc: 'Salário', amount: 560000, date: bd(5), cat: 'salario', recurring: 'monthly' });
  T({ type: 'in', desc: 'Freela de design', amount: 120000, date: ymd(dateOf(n0, Math.min(d.getDate(), 8))), cat: 'extra', source: 'pluggy', pid: 'demo-in1' });
  T({ desc: 'Aluguel', amount: 145000, date: bd(5), cat: 'moradia', seg: 'casa', segSrc: 'user', recurring: 'monthly' });
  T({ desc: 'Plano de saúde', amount: 41200, date: bd(10), cat: 'saude', seg: 'saude', segSrc: 'user', recurring: 'monthly' });
  T({ desc: 'Luz e internet', amount: 38000, date: bd(20), cat: 'contas', seg: 'serv', segSrc: 'user', recurring: 'monthly', est: true });
  T({ desc: 'Condomínio', amount: 52000, date: bd(9), cat: 'moradia', seg: 'casa', segSrc: 'user', recurring: 'monthly' });
  T({ desc: 'IPVA', amount: 112000, date: `${y + 1}-01-10`, cat: 'impostos', seg: 'imp', segSrc: 'user', est: true });
  // Pix e débitos (conta corrente), com CNPJ de exemplo
  [[2, 'Pix Padaria Boa Massa', 3200, 'rest', '11222333000181'], [6, 'Pix Feira do Bairro', 8400, 'super', ''], [9, 'Pix Barbearia Fio', 6000, 'serv', '']].forEach(([dd, desc, v, sg, cnpj]) => T({ desc, amount: v, date: ymd(dateOf(n0, Math.min(d.getDate(), dd))), cat: segOf(sg).cat, seg: sg, segSrc: cnpj ? 'cnpj' : 'name', source: 'pluggy', pid: 'demo-' + uid(), cnpj, status: 'posted' }));
  S.cnpjCache = { '11222333000181': { nome: 'PADARIA BOA MASSA LTDA', fantasia: 'Padaria Boa Massa', cnae: '5611201', cnaeDescricao: 'Restaurantes e similares' } };
  // compras no cartão: [cartão, meses atrás, dia, descrição, valor, segmento, mcc]
  const P = [
    [c1, 3, 8, 'Supermercado Pão', 41200, 'super', '5411'], [c1, 3, 14, 'iFood *Pizzaria', 7890, 'deliv', '5812'], [c1, 3, 21, 'Posto Shell', 18000, 'comb', '5541'], [c1, 3, 27, 'Drogaria Rosa', 9450, 'saude', '5912'],
    [c1, 2, 3, 'Uber *Trip', 3890, 'transp', '4121'], [c1, 2, 9, 'Supermercado Pão', 47850, 'super', '5411'], [c1, 2, 16, 'Cinema Cinépolis', 8800, 'lazer', '7832'], [c1, 2, 23, 'Renner', 29900, 'vest', '5651'], [c1, 2, 28, 'Posto Shell', 17500, 'comb', '5541'],
    [c1, 1, 4, 'iFood *Burger', 6490, 'deliv', '5812'], [c1, 1, 10, 'Supermercado Pão', 52300, 'super', '5411'], [c1, 1, 15, 'Amazon Marketplace', 18990, 'compras', '5942'], [c1, 1, 19, 'Restaurante Sabor', 14200, 'rest', '5812'], [c1, 1, 26, 'Drogaria Rosa', 12780, 'saude', '5912'],
    [c1, 0, 1, 'Uber *Trip', 2790, 'transp', '4121'], [c1, 0, 2, 'Posto Shell', 19000, 'comb', '5541'], [c1, 0, 3, 'Supermercado Pão', 43600, 'super', '5411'], [c1, 0, 4, 'iFood *Sushi', 11890, 'deliv', '5812'],
    [c2, 3, 6, 'Smart Fit', 12990, 'lazer', '7997'], [c2, 3, 18, 'Magazine Luiza', 24900, 'eletro', '5732'], [c2, 2, 6, 'Smart Fit', 12990, 'lazer', '7997'], [c2, 2, 12, 'Petz', 21500, 'pet', '5995'], [c2, 2, 25, 'Decolar passagem', 68000, 'viagem', '4722'],
    [c2, 1, 6, 'Smart Fit', 12990, 'lazer', '7997'], [c2, 1, 14, 'Livraria Cultura', 9700, 'edu', '5942'], [c2, 1, 22, 'Ótica Visão', 38000, 'saude', '8043'],
    [c2, 0, 1, 'Smart Fit', 12990, 'lazer', '7997'], [c2, 0, 2, 'Restaurante Sabor', 8600, 'rest', '5812'], [c2, 0, 3, 'Amazon Marketplace', 7890, 'compras', '5942'],
  ];
  P.forEach(([cd, ago, dd, desc, v, sg, mcc]) => {
    const i = n0 - ago, day = ago === 0 ? Math.min(dd, d.getDate()) : dd, recent = ago === 0 && day >= d.getDate() - 1;
    T({ desc, amount: v, date: ymd(dateOf(i, day)), cat: segOf(sg).cat, seg: sg, segSrc: 'mcc', mcc, source: 'pluggy', pid: 'demo-' + uid(), status: recent ? 'pending' : 'posted', acc: null, card: cd });
  });
  // assinaturas no cartão e parcelados (séries previstas)
  [['Netflix', 4490], ['Spotify', 2190], ['Prime Video', 5290]].forEach(([nm, v]) => T({ desc: nm, amount: v, date: bd(8), cat: 'assinaturas', seg: 'assin', segSrc: 'name', recurring: 'monthly', acc: null, card: c1 }));
  const serie = (cd, desc, parcela, n, k, sg, mcc) => { const key = `inst|${desc.toLowerCase()}|${n}|${parcela}|${cd}`; T({ desc, amount: parcela * (n - k + 1), date: ymd(dateOf(n0 - 2, 15)), cat: segOf(sg).cat, seg: sg, segSrc: 'mcc', mcc, source: 'pluggy', pid: key, series: key, instN: k, instT: n, installments: n - k + 1, acc: null, card: cd, status: 'posted' }); };
  serie(c1, 'Notebook Dell', 38900, 12, 2, 'eletro', '5732'); serie(c2, 'Geladeira Brastemp', 21500, 10, 4, 'casa', '5722');
  // faturas fechadas, com um pouco de encargos
  _cache = null; S.bills = [];
  [c1, c2].forEach(cd => [3, 2, 1].forEach(ago => { const i = n0 - ago, v = cardInvoice(cd, i), c = cardById(cd), due = dateOf(i, c.dueDay); if (!v.spent) return; const extra = cd === c2 && ago === 2 ? 1890 : 0; S.bills.push({ id: uid(), pid: 'demo-bill-' + cd + ago, cardId: cd, dueDate: ymd(due), total: Math.round(v.spent) + extra, minimum: Math.round(v.spent * .15), charges: extra ? [{ type: 'IOF', amount: extra }] : [] }); }));
  const dl = idxOf(new Date(y, m0 + 7, 1)), dls = `${mYear(dl)}-${pad(dl % 12 + 1)}`;
  S.goals = [{ id: uid(), name: 'Viagem', target: 300000, saved: 60000, deadline: dls }, { id: uid(), name: 'Celular novo', target: 240000, saved: 0, deadline: '' }];
  S.invest = [{ id: uid(), name: 'Poupança', amount: 260000, put: 248000, liq: 'No mesmo dia' }, { id: uid(), name: 'CDB de liquidez diária', amount: 140000, put: 127000, liq: 'No mesmo dia' }, { id: uid(), name: 'Caixinha do banco', amount: 60000, put: 56000, liq: 'No mesmo dia' }];
  S.reserve = { saved: 400000, monthly: 60000 }; S.budgets = { delivery: 30000, lazer: 20000, mercado: 130000 };
  S.sync = { last: ymd(d) }; UI.cd = { card: 'all', i: null, grp: 'date' };
  UI.ob = null; save(); render(); toast('Dados de exemplo carregados 🐾');
}

/* ===== onboarding / diagnóstico ===== */
const OB = [
  { t: 'Oi! Eu sou o Caramelo 🐶', s: 'Respondo 8 perguntas rápidas, com valores aproximados, e faço o seu diagnóstico. Não precisa conectar nada: seus dados ficam só neste aparelho.', f: [{ n: 'name', l: 'Como posso te chamar?', k: 'text' }] },
  { t: 'Como entra a sua renda?', s: 'Isso muda o tamanho da reserva ideal.', f: [{ n: 'income', k: 'opt', o: [['fixed', 'Fixa', 'CLT, servidor, aposentadoria'], ['variable', 'Variável', 'Autônomo, PJ, comissão, bicos']] }] },
  { t: 'Quanto cai por mês?', s: 'Renda líquida, o que realmente chega na conta.', f: [{ n: 'inc', l: 'Renda mensal (R$)', k: 'money' }] },
  { t: 'Quais são suas contas fixas?', s: 'Aluguel, condomínio, luz, internet, escola, plano de saúde.', f: [{ n: 'fix', l: 'Contas fixas por mês (R$)', k: 'money' }] },
  { t: 'E o dia a dia?', s: 'Mercado, transporte e saúde.', f: [{ n: 'day', l: 'Dia a dia por mês (R$)', k: 'money' }] },
  { t: 'Lazer e extras', s: 'Delivery, bares, assinaturas e compras.', f: [{ n: 'fun', l: 'Lazer e extras por mês (R$)', k: 'money' }] },
  { t: 'Parcelas e dívidas', s: 'Quanto da fatura do cartão já está comprometido com parcelas, e se você paga juros.', f: [{ n: 'par', l: 'Parcelas por mês (R$)', k: 'money' }, { n: 'jur', l: 'Juros de rotativo ou cheque especial por mês (R$)', k: 'money' }] },
  { t: 'Quanto você tem hoje?', s: 'Valores aproximados servem.', f: [{ n: 'bal', l: 'Saldo na conta hoje (R$)', k: 'money' }, { n: 'sav', l: 'Total guardado ou investido (R$)', k: 'money' }] },
];
function startOb() { UI.ob = { step: 0, d: { income: 'fixed' } }; render(); }
function obHtml() {
  const o = UI.ob;
  if (o.step >= OB.length) return obResult();
  const q = OB[o.step];
  return `<div class="ob"><div class="in"><div class="steps">${OB.map((_, j) => `<i class="${j <= o.step ? 'on' : ''}"></i>`).join('')}</div>
  <div style="text-align:center">${dog(o.step === 0 ? 'celebrate' : o.step === 6 ? 'thinking' : 'happy', 'lg')}</div>
  <h1 class="big">${q.t}</h1><p class="muted">${q.s}</p>
  <form id="obf" style="flex:1">${q.f.map(f => f.k === 'opt' ? `<div class="tl" style="margin-top:16px">${f.o.map(([v, l, d]) => `<button type="button" class="opt ${o.d.income === v ? 'on' : ''}" data-a="obOpt" data-v="${v}"><b>${l}</b><div class="small muted">${d}</div></button>`).join('')}</div>` : field(f.l, f.k === 'money' ? `<input name="${f.n}" inputmode="decimal" placeholder="0,00" value="${o.d[f.n] ? num2(o.d[f.n]) : ''}" autocomplete="off">` : `<input name="${f.n}" value="${esc(o.d[f.n] || '')}" autocomplete="given-name">`)).join('')}
  <div class="row" style="margin-top:24px">${o.step > 0 ? '<button type="button" class="btn sec" data-a="obBack">Voltar</button>' : ''}<button class="btn grow">${o.step === OB.length - 1 ? 'Ver meu diagnóstico' : 'Continuar'}</button></div></form>
  ${o.step === 0 ? '<button class="btn ghost block" style="margin-top:14px" data-a="demo">Explorar com dados de exemplo</button>' : ''}</div></div>`;
}
function obFinish() {
  const d = UI.ob.d, keep = S.settings;
  S = DEF(); Object.assign(S.settings, keep, { name: d.name || '', income: d.income, onboarded: true, essentialEst: (d.fix || 0) + (d.day || 0) });
  const ac = uid(), mk = (o) => S.tx.push({ id: uid(), type: 'out', installments: 1, recurring: 'monthly', est: true, acc: ac, card: null, at: Date.now() - 1, ...o }), b = ymd(dateOf(nowIdx() - 1, 5));
  S.accounts = [{ id: ac, name: 'Minha conta', initial: d.bal || 0, since: Date.now() }];
  if (d.inc) mk({ type: 'in', desc: 'Renda', amount: d.inc, date: b, cat: 'salario', est: d.income === 'variable' });
  if (d.fix) mk({ desc: 'Contas fixas', amount: d.fix, date: b, cat: 'moradia' });
  if (d.day) mk({ desc: 'Dia a dia', amount: d.day, date: ymd(dateOf(nowIdx() - 1, 15)), cat: 'mercado' });
  if (d.fun) mk({ desc: 'Lazer e extras', amount: d.fun, date: ymd(dateOf(nowIdx() - 1, 22)), cat: 'lazer' });
  if (d.par) mk({ desc: 'Parcelas do cartão', amount: d.par, date: ymd(dateOf(nowIdx() - 1, 12)), cat: 'compras' });
  if (d.jur) mk({ desc: 'Juros e encargos', amount: d.jur, date: ymd(dateOf(nowIdx() - 1, 12)), cat: 'dividas' });
  if (d.sav) { S.invest = [{ id: uid(), name: 'Guardado (informado)', amount: d.sav, put: d.sav, liq: 'No mesmo dia' }]; S.reserve.saved = d.sav; }
  UI.ob.step = OB.length; save();
}
function obResult() {
  const d = UI.ob.d, sp = (d.fix || 0) + (d.day || 0) + (d.fun || 0) + (d.par || 0) + (d.jur || 0), left = (d.inc || 0) - sp, ess = (d.fix || 0) + (d.day || 0), mult = d.income === 'variable' ? 6 : 3;
  const meses = ess ? (d.sav || 0) / ess : 0, mood = left < 0 ? 'worried' : meses >= mult ? 'celebrate' : 'happy';
  const parts = [{ v: d.fix || 0, c: 'var(--c1)', n: 'Contas fixas' }, { v: d.day || 0, c: 'var(--c3)', n: 'Dia a dia' }, { v: d.fun || 0, c: 'var(--c5)', n: 'Lazer e extras' }, { v: d.par || 0, c: 'var(--c2)', n: 'Parcelas' }, { v: d.jur || 0, c: 'var(--bad)', n: 'Juros' }, { v: Math.max(0, left), c: 'var(--ok)', n: 'Sobra' }];
  const mm = analyze(), t = tips(mm).slice(0, 3);
  return `<div class="ob"><div class="in"><div style="text-align:center">${dog(mood, 'lg')}</div><h1 class="big">Seu diagnóstico${d.name ? ', ' + esc(d.name) : ''}</h1>
  <div class="grid" style="margin-top:12px"><div class="card"><div class="small muted">${left >= 0 ? 'Sobram por mês' : 'Faltam por mês'}</div><div class="num ${left >= 0 ? 'ok' : 'bad'}" style="font-size:2rem">${fmtR(Math.abs(left))}</div><div class="small muted">${d.inc ? Math.round(left / d.inc * 100) : 0}% da renda</div></div>
  <div class="card"><div class="row wrapx">${donut(parts.map(p => ({ v: p.v, c: p.c.startsWith('var') ? getComputedStyle(document.documentElement).getPropertyValue(p.c.slice(4, -1)).trim() : p.c })), [fmtR(d.inc || 0), 'de renda'])}<div class="grow small">${parts.filter(p => p.v > 0).map(p => `<div class="row" style="padding:3px 0"><i style="width:10px;height:10px;border-radius:3px;background:${p.c}"></i><span class="grow">${p.n}</span><b>${fmtR(p.v)}</b></div>`).join('')}</div></div></div>
  <div class="card"><div class="small muted">Sua reserva dura</div><div class="num" style="font-size:2rem">${meses.toFixed(1).replace('.', ',')} ${meses === 1 ? 'mês' : 'meses'}</div><div class="small muted">O ideal para o seu perfil é ${mult} meses de despesas essenciais.</div></div></div>
  <h2 style="margin:18px 0 8px">Primeiras dicas do Caramelo</h2><div class="stack">${t.map(x => `<div class="card tip ${x.lvl}"><h3>${x.title}</h3><p class="small muted">${x.body}</p></div>`).join('')}</div>
  <button class="btn block" style="margin-top:22px" data-a="obDone">Ir para o app</button></div></div>`;
}

/* ===== importar / exportar ===== */
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); }
function addImported(rows) {
  const keyOf = t => `${t.date}|${t.desc.toLowerCase()}|${t.amount}|${t.type}`, have = new Set(S.tx.map(keyOf)); let n = 0;
  rows.forEach(r => { const t = { id: uid(), type: r.v < 0 ? 'out' : 'in', desc: r.desc, amount: Math.abs(r.v), date: r.date, cat: r.v < 0 ? guessCat(r.desc) : 'outras_in', acc: S.accounts[0]?.id || null, card: null, installments: 1, recurring: 'none', est: false, at: 0 }; if (t.amount > 0 && !have.has(keyOf(t))) { S.tx.push(t); have.add(keyOf(t)); n++; } });
  return n;
}
function importFile(file) {
  const rd = new FileReader();
  rd.onload = () => {
    const txt = String(rd.result);
    try {
      if (/\.json$/i.test(file.name)) { const j = JSON.parse(txt); if (!j.tx || !j.settings) throw 0; S = Object.assign(DEF(), j); save(); render(); return toast('Backup restaurado'); }
      if (!S.accounts.length) { toast('Crie uma conta antes de importar.'); return; }
      let rows = [];
      if (/<STMTTRN>/i.test(txt)) {
        for (const b of txt.matchAll(/<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi)) {
          const g = tag => (b[1].match(new RegExp('<' + tag + '>([^<\\r\\n]*)', 'i')) || [])[1]?.trim(), dt = g('DTPOSTED') || '', amt = g('TRNAMT');
          if (dt.length >= 8 && amt) rows.push({ date: `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`, desc: g('MEMO') || g('NAME') || 'Lançamento', v: Math.round(parseFloat(amt.replace(',', '.')) * 100) });
        }
      } else {
        const lines = txt.split(/\r?\n/).filter(l => l.trim()), sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
        lines.forEach(l => {
          const cells = l.split(sep).map(x => x.replace(/^"|"$/g, '').trim()), dc = cells.find(c => /^(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})$/.test(c)); if (!dc) return;
          const date = dc.includes('/') ? dc.split('/').reverse().join('-') : dc, rest = cells.filter(c => c !== dc), ac = [...rest].reverse().find(c => /^-?[\d.,]+$/.test(c.replace(/\s|R\$/g, '')) && /\d/.test(c)); if (!ac) return;
          const desc = rest.filter(c => c !== ac).sort((a, b) => b.length - a.length)[0] || 'Lançamento'; rows.push({ date, desc, v: parseMoney(ac) });
        });
      }
      if (!rows.length) return toast('Não consegui ler lançamentos desse arquivo.');
      const n = addImported(rows); save(); render(); toast(`${n} lançamentos importados. Revise as categorias.`);
    } catch (e) { toast('Arquivo inválido.'); }
  };
  rd.readAsText(file);
}

/* ===== importar a planilha antiga (CSV com colunas escolhidas por você) ===== */
function parseCsv(txt) {
  txt = txt.replace(/^\ufeff/, ''); const first = txt.split(/\r?\n/, 1)[0], sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length && /;/.test(first) ? ';' : (/\t/.test(first) ? '\t' : ',');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cur.trim()); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cur.trim()); cur = ''; if (row.some(x => x)) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur.trim()); if (row.some(x => x)) rows.push(row); return rows;
}
const guessCol = (head, re) => head.findIndex(h => re.test(h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
function sheetImport(rows) {
  const head = rows[0], opt = (sel, none) => `${none ? '<option value="-1">(não tem)</option>' : ''}${head.map((h, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(h || 'Coluna ' + (i + 1))}</option>`).join('')}`;
  const g = { name: guessCol(head, /nome|descri|item|conta|despesa|gasto/), amount: guessCol(head, /valor|preco|r\$|total/), day: guessCol(head, /^dia|venc/), date: guessCol(head, /data/), cat: guessCol(head, /categ|segm|tipo de/), kind: guessCol(head, /^tipo$|entrada|natureza/) };
  const prev = rows.slice(1, 4).map(r => `<tr>${head.map((h, i) => `<td>${esc(r[i] || '')}</td>`).join('')}</tr>`).join('');
  openSheet('Importar planilha', `<p class="muted small">Li ${rows.length - 1} linhas. Diga o que é cada coluna da sua planilha.</p><div class="sheetwrap" style="max-height:140px;margin:8px 0"><table class="sheet-t"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${prev}</tbody></table></div>
  ${field('O que são essas linhas?', '<select name="mode"><option value="fix">Despesas fixas (todo mês)</option><option value="fixin">Entradas fixas (todo mês)</option><option value="pont">Gastos pontuais (com data)</option><option value="mix">Pontuais, com data e entrada/saída pelo sinal do valor</option></select>')}
  ${field('Coluna do nome', `<select name="name">${opt(g.name < 0 ? 0 : g.name)}</select>`)}${field('Coluna do valor', `<select name="amount">${opt(g.amount < 0 ? 1 : g.amount)}</select>`)}
  ${field('Coluna do dia do mês (fixas)', `<select name="day">${opt(g.day, 1)}</select>`)}${field('Coluna da data completa (pontuais)', `<select name="date">${opt(g.date, 1)}</select>`)}
  ${field('Coluna da categoria ou segmento', `<select name="cat">${opt(g.cat, 1)}</select>`)}
  <button class="btn block lg" style="margin-top:18px">Importar</button>`, f => {
    if (!S.accounts.length) { toast('Crie uma conta antes de importar.'); return false; }
    const col = k => parseInt(f[k], 10), acc = S.accounts[0].id, today = new Date(), made = [];
    rows.slice(1).forEach(r => {
      const name = (r[col('name')] || '').trim(), raw = r[col('amount')] || '', v = parseMoney(raw); if (!name || !v) return;
      let type = f.mode === 'fixin' ? 'in' : f.mode === 'mix' && /^\s*(-|\(|−)/.test(raw) ? 'out' : f.mode === 'mix' ? 'in' : 'out';
      const ct = col('cat') >= 0 ? (r[col('cat')] || '').toLowerCase() : '', sg = SEGS.find(x => x.n.toLowerCase() === ct || ct && x.n.toLowerCase().includes(ct)) || null;
      const seg = type === 'out' ? (sg ? sg.id : nameSeg(name + ' ' + ct) || 'outros') : '', rec = f.mode === 'fix' || f.mode === 'fixin';
      let date;
      if (rec) { const dn = col('day') >= 0 ? parseInt(r[col('day')], 10) : NaN; date = ymd(dateOf(nowIdx(), dn >= 1 && dn <= 31 ? dn : 1)); }
      else { const dc = col('date') >= 0 ? r[col('date')] : ''; const m = dc.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) || []; date = m[3] ? `${m[3]}-${pad(+m[2])}-${pad(+m[1])}` : /^\d{4}-\d{2}-\d{2}$/.test(dc) ? dc : ymd(today); }
      if (rec && S.tx.some(t => t.recurring === 'monthly' && t.type === type && t.desc.toLowerCase() === name.toLowerCase() && t.amount === Math.abs(v))) return;
      const cat = type === 'in' ? (/sal[aá]rio|folha/i.test(name) ? 'salario' : 'outras_in') : segOf(seg).cat;
      made.push({ id: uid(), type, desc: name, amount: Math.abs(v), date, cat, seg: seg || undefined, segSrc: seg ? (sg ? 'user' : 'name') : undefined, acc, card: null, installments: 1, recurring: rec ? 'monthly' : 'none', est: false, at: Date.now(), source: 'planilha' });
    });
    if (!made.length) { toast('Nenhuma linha válida com nome e valor.'); return false; }
    S.tx.push(...made); save(); render(); toast(`${made.length} lançamentos importados ✓`);
  });
}
const impSheet = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.tsv,.txt'; i.onchange = () => { const f = i.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const rows = parseCsv(String(rd.result)); if (rows.length < 2) return toast('Não achei linhas nessa planilha. Salve como CSV no Excel/Google Planilhas.'); sheetImport(rows); }; rd.readAsText(f); }; i.click(); };

/* ===== ações ===== */
const A = {
  goto: d => { let v = d.v; if (d.sub) UI.sub[v === 'tx' ? 'lanc' : v] = d.sub; if (v === 'proj' || v === 'plan') { UI.sub.more = v; v = 'more'; } UI.view = v; UI.off = 0; render(); scrollTo(0, 0); },
  cdCard: d => { UI.cd.card = d.c; UI.cd.i = null; render(); }, cdInv: d => { UI.cd.i = +d.i; render(); }, cdGrp: d => { UI.cd.grp = d.g; render(); },
  cdOpen: d => { UI.cd = { ...UI.cd, card: d.c, i: null }; A.goto({ v: 'cards' }); },
  cdReview: () => { const t = S.tx.find(x => x.card && x.segSrc === 'review'); UI.cd = { ...UI.cd, card: t ? t.card : 'all', i: null, grp: 'seg' }; A.goto({ v: 'cards' }); },
  newKind: d => txForm(null, d.k === 'in' ? { type: 'in' } : d.k === 'fix' ? { type: 'out', recurring: 'monthly' } : { type: 'out' }),
  pauseFix: d => { const t = S.tx.find(x => x.id === d.id); if (t) { t.paused = !t.paused; save(); render(); toast(t.paused ? 'Pausada: não entra nas contas' : 'Ativada ✓'); } },
  cell: d => { const r = SHEET[+d.r], it = r && r.get(+d.c).items; if (it) openSheet(`${r.label} · ${mLong(SCOLS[+d.c] % 12 + 0)} ${mYear(SCOLS[+d.c])}`, `<div class="list">${[...it].sort((a, b) => b.abs - a.abs).map(o => o.tx.card ? cardRow(o, false) : occRow(o)).join('')}</div>`); },
  exportSheet: () => { const q = x => `"${String(x).replace(/"/g, '""')}"`, f = v => (v == null ? '' : (v / 100).toFixed(2).replace('.', ',')); download('caramelo-planilha.csv', '\ufeff' + [['', ...SCOLS.map(i => `${MES[i % 12]}/${mYear(i)}`)].map(q).join(';'), ...SHEET.map(r => r.h ? q(r.h) : [q(r.label), ...SCOLS.map((i, j) => f(r.get(j).v))].join(';'))].join('\n'), 'text/csv'); },
  nav: d => A.goto(d), sub: d => { UI.sub[d.g] = d.s; UI.off = 0; render(); },
  closeSheet, newTx: () => txForm(), editTx: d => txForm(d.id),
  txType: (d, el) => { const f = el.closest('form'); f.type.value = d.t; f.querySelectorAll('.seg button').forEach(b => { b.className = b.dataset.t === d.t ? 'on ' + (d.t === 'in' ? 'in' : '') : ''; }); $('#catchips').innerHTML = catChips(d.t, d.t === 'in' ? 'salario' : 'super'); },
  dateQ: (d, el) => { const x = new Date(); x.setDate(x.getDate() + +d.d); el.closest('form').date.value = ymd(x); },
  delTx: d => { const t = S.tx.find(x => x.id === d.id); S.tx = S.tx.filter(x => x.id !== d.id); save(); closeSheet(); render(); toast('Lançamento excluído', { label: 'Desfazer', fn: () => { if (t) { S.tx.push(t); save(); render(); } } }); },
  off: d => { UI.off = clamp(UI.off + +d.d, -12, 11); render(); }, flt: d => { UI.flt = d.f; UI.sub.lanc = 'todos'; render(); },
  pickMonth: d => { UI.k = +d.k; render(); },
  tipAct: d => { const t = tips(M)[+d.i]; if (t && t.act) A[t.act.a] ? A[t.act.a](t.act.d || {}) : 0; },
  startOb,
  sepGoal: d => { const i = nowIdx() + +d.k; S.goals.push({ id: uid(), name: 'Separar: ' + d.name, target: +d.target, saved: 0, deadline: `${mYear(i)}-${pad(i % 12 + 1)}` }); save(); A.goto({ v: 'plan', sub: 'res' }); toast('Meta criada! 🐾'); },
  ask: d => ask(d.q), askgo: () => ask($('#askin').value),
  bark: (d, el) => { const s = el.closest('svg') || el; s.classList.remove('bark'); void s.getBoundingClientRect(); s.classList.add('bark'); toast(['Au! 🐾', 'Au au! 🐶', 'Rrrruff! 🦴'][Math.floor(Math.random() * 3)]); },
  aporte: d => aporteForm(d.k === 'goal' ? 'goal' : 'res', d.id),
  resMonthly: () => openSheet('Quanto guardar por mês?', `${field('Valor por mês (R$)', moneyIn('v', S.reserve.monthly))}<button class="btn block" style="margin-top:16px">Salvar</button>`, f => { S.reserve.monthly = parseMoney(f.v); save(); render(); }),
  goal: d => goalForm(d.id), delGoal: d => confirmBox('Excluir esta meta?', () => { S.goals = S.goals.filter(g => g.id !== d.id); save(); closeSheet(); render(); }),
  acc: d => accountForm(d.id), delAcc: d => confirmBox('Excluir esta conta?', () => { S.accounts = S.accounts.filter(a => a.id !== d.id); save(); closeSheet(); render(); }),
  card: d => cardForm(d.id), delCard: d => confirmBox('Excluir este cartão? Os lançamentos dele continuam, como pagos na conta.', () => { S.cards = S.cards.filter(c => c.id !== d.id); S.tx.forEach(t => { if (t.card === d.id) t.card = null; }); save(); closeSheet(); render(); }),
  inv: d => investForm(d.id), delInv: d => confirmBox('Excluir esta aplicação?', () => { S.invest = S.invest.filter(i => i.id !== d.id); save(); closeSheet(); render(); }),
  budget: budgetForm,
  exportJson: () => download('caramelo-backup.json', JSON.stringify(S, null, 1), 'application/json'),
  exportCsv: () => download('caramelo-lancamentos.csv', 'data;descricao;categoria;valor\n' + allOcc().map(o => `${ymd(o.date)};"${o.tx.desc.replace(/"/g, '""')}";${catOf(o.tx.cat).n};${(o.amount / 100).toFixed(2).replace('.', ',')}`).join('\n'), 'text/csv'),
  demo: () => (S.tx.length ? confirmBox('Isso substitui seus dados atuais pelos de exemplo. Continuar?', loadDemo) : loadDemo()),
  wipe: () => confirmBox('Apagar TODOS os seus dados deste aparelho? Isso não pode ser desfeito.', () => { S = DEF(); save(); UI.view = 'home'; render(); }),
  obOpt: d => { UI.ob.d.income = d.v; render(); },
  obBack: () => { collectOb(); UI.ob.step--; render(); },
  obDone: () => { UI.ob = null; UI.view = 'home'; render(); scrollTo(0, 0); },
};
function collectOb() { const f = $('#obf'); if (!f) return; const q = OB[UI.ob.step]; q.f.forEach(x => { if (x.k === 'money') UI.ob.d[x.n] = parseMoney(f[x.n].value); else if (x.k === 'text') UI.ob.d[x.n] = f[x.n].value.trim(); }); }
function ask(q) {
  q = (q || '').trim(); if (!q) return;
  UI.chat.push({ r: 'u', t: q }); UI.chat.push({ r: 'c', t: answer(q) }); if (UI.chat.length > 20) UI.chat = UI.chat.slice(-20);
  render(); const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight;
}


/* ===== sincronização bancária (Meu Pluggy via servidor próprio) ===== */
const PAYRE = /pagamento (de )?fatura|pgto fatura|fatura (cart|paga)|pagamento recebido|pagamento on ?line/i;
function applySync(d) {
  S.sync = S.sync || {}; const n = { acc: 0, tx: 0, inv: 0 }, accMap = {}, cardMap = {};
  d.accounts.forEach(a => {
    if (a.kind === 'bank') {
      let x = S.accounts.find(z => z.pid === a.pid); if (!x) { x = { id: uid(), pid: a.pid, name: a.name, initial: 0, since: 0 }; S.accounts.push(x); n.acc++; }
      x.name = a.name; x.initial = a.balance; x.since = Date.now(); accMap[a.pid] = x.id;
    } else {
      let c = S.cards.find(z => z.pid === a.pid); if (!c) { c = { id: uid(), pid: a.pid, name: a.name, closeDay: 5, dueDay: 12, limit: 0 }; S.cards.push(c); n.acc++; }
      c.name = a.name; if (a.creditLimit) c.limit = a.creditLimit; if (a.closeDay) c.closeDay = a.closeDay; if (a.dueDay) c.dueDay = a.dueDay; cardMap[a.pid] = c.id;
    }
  });
  const byPid = new Map(S.tx.filter(t => t.pid).map(t => [t.pid, t])), seen = new Set(), lo = d.from || '0000-00-00', hi = d.to || '9999-12-31';
  const fields = t => ({ status: t.status === 'PENDING' ? 'pending' : 'posted', billId: t.billId || '', mcc: t.mcc || '', cnpj: t.cnpj || '', merchant: t.merchant || '' });
  (d.bills || []).forEach(b => {
    const cardId = cardMap[b.acc]; if (!cardId) return;
    const v = { pid: b.pid, cardId, dueDate: b.dueDate, total: b.total, minimum: b.minimum, charges: b.charges || [] }, x = S.bills.find(z => z.pid === b.pid);
    if (x) Object.assign(x, v); else S.bills.push({ id: uid(), ...v });
  });
  d.transactions.forEach(t => {
    if (!t.amount || !/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return;
    const isCard = t.kind === 'card';
    if (!isCard && t.date > (d.today || t.date)) return;
    if (!isCard && PAYRE.test(t.desc)) return;            // pagamento de fatura: já contado nas compras do cartão
    if (isCard && t.dir === 'in' && PAYRE.test(t.desc)) return;
    const f = fields(t), ex = byPid.get(t.pid);
    if (ex) { seen.add(t.pid); Object.assign(ex, f); if (!ex.rev) { ex.amount = t.amount; ex.date = t.date; } return; }
    const base = { id: uid(), source: 'pluggy', type: t.dir, desc: t.desc, amount: t.amount, date: t.date, acc: isCard ? null : accMap[t.acc] || null, card: isCard ? cardMap[t.acc] || null : null, recurring: 'none', est: false, at: 0, ...f };
    if (t.inst && t.dir === 'out') {
      const key = 'inst|' + t.desc.toLowerCase().replace(/\s*\d+\/\d+\s*$/, '').trim() + '|' + t.inst.total + '|' + t.amount + '|' + (cardMap[t.acc] || '');
      const old = byPid.get(key); seen.add(key);
      if (old) { if (f.status === 'posted') old.status = 'posted'; return; }
      const rest = Math.max(1, t.inst.total - t.inst.n + 1), sx = { ...base, cat: guessCat(t.desc), pid: key, series: key, instN: t.inst.n, instT: t.inst.total, amount: t.amount * rest, installments: rest };
      S.tx.push(sx); byPid.set(key, sx); n.tx++; return;
    }
    const tx = { ...base, cat: t.dir === 'in' ? (/sal[aá]rio|folha|vencimento|proventos/i.test(t.desc) ? 'salario' : /rendimento|juros|dividendo/i.test(t.desc) ? 'rendimentos' : 'outras_in') : guessCat(t.desc), pid: t.pid, installments: 1 };
    S.tx.push(tx); byPid.set(t.pid, tx); seen.add(t.pid); n.tx++;
  });
  // compra pendente que sumiu da Pluggy (virou lançamento definitivo com outro id ou foi cancelada)
  const gone = S.tx.filter(t => t.source === 'pluggy' && t.status === 'pending' && t.card && !seen.has(t.pid) && t.date >= lo && t.date <= hi);
  if (gone.length) { const g = new Set(gone); S.tx = S.tx.filter(t => !g.has(t)); }
  reseg();
  d.investments.forEach(v => {
    let i = S.invest.find(z => z.pid === v.pid);
    if (!i) { i = { id: uid(), pid: v.pid, name: v.name, amount: 0, put: v.put || v.amount, liq: 'Ver no banco' }; S.invest.push(i); n.inv++; }
    i.amount = v.amount; i.name = v.name;
  });
  S.sync.last = ymd(new Date()); save(); render(); return n;
}
let syncing = false;
function syncFail(msg) { syncing = false; render(); toast(msg); }
function loginSheet(after) {
  openSheet('Entrar para atualizar', `<p class="muted small">Digite a senha do seu app para buscar os dados dos bancos. Você fica conectado por 30 dias neste aparelho.</p>${field('Senha', '<input name="pw" type="password" autocomplete="current-password" required>')}<button class="btn block lg" style="margin-top:18px">Entrar e atualizar</button>`, f => {
    if (!f.pw) { toast('Digite a senha.'); return false; }
    fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: f.pw }) })
      .then(async r => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Erro ' + r.status); closeSheet(); (after || syncFlow)(); })
      .catch(e => toast('Não deu para entrar: ' + e.message));
    return false;
  });
}
async function syncFlow() {
  if (syncing) return; syncing = true;
  document.querySelectorAll('[data-a=syncFlow]').forEach(b => { b.disabled = true; b.textContent = 'Atualizando…'; });
  let r, d = null;
  try { r = await fetch('/api/sync' + (S.sync && S.sync.last ? '?since=' + S.sync.last : '')); d = await r.json().catch(() => null); }
  catch (e) { return syncFail('Sem conexão com o servidor. Isso só funciona no endereço do seu app (Vercel).'); }
  if (r.status === 401) { syncing = false; render(); return loginSheet(); }
  if (r.status === 404 || !d) return syncFail('Esta função só existe no endereço do seu servidor (Vercel), não nesta versão de demonstração.');
  if (!r.ok) return syncFail(d.error || 'O servidor respondeu com erro ' + r.status);
  const n = applySync(d); syncing = false; cnpjLookup();
  S.sync.warn = d.warnings || []; save(); render();
  toast(n.tx ? `Pronto! ${n.tx} lançamento${n.tx > 1 ? 's' : ''} novo${n.tx > 1 ? 's' : ''} ✓` : 'Tudo em dia, nada novo ✓');
}
A.impSheet = impSheet; A.syncFlow = syncFlow; A.syncNow = syncFlow;
A.syncOut = async () => { try { await fetch('/api/logout', { method: 'POST' }); } catch (e) { /* offline */ } toast('Você saiu da conexão com os bancos'); };
A.hideSetup = () => { S.settings.hideSetup = true; save(); render(); };

/* ===== nuvem: guarda uma cópia no servidor (necessário para o WhatsApp lançar e responder) ===== */
const CLOUD = { busy: false, timer: null, dirty: false };
function persistLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sem storage */ } }
function cloudSchedule() { CLOUD.dirty = true; clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(() => cloudSync(), 2500); }
async function cloudSync(first) {
  if (!S.settings.cloud || CLOUD.busy) return; CLOUD.busy = true;
  try {
    const r = await fetch('/api/state'); if (r.status === 401) { if (first) loginSheet(() => cloudSync(true)); return; } if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Erro ' + r.status);
    const d = await r.json(); let changed = false;
    if (d.state && d.rev > (S.settings.cloudRev || 0) && !CLOUD.dirty && !first) { const keep = { ...S.settings, cloud: true }; S = Object.assign(DEF(), d.state); S.settings = Object.assign(S.settings, keep); changed = true; }   // outro aparelho atualizou
    const ack = [];
    for (const o of d.inbox || []) {
      if (o.op === 'add' && !S.tx.some(t => t.id === o.tx.id)) { S.tx.push(o.tx); changed = true; }
      if (o.op === 'del' && S.tx.some(t => t.id === o.id)) { S.tx = S.tx.filter(t => t.id !== o.id); changed = true; }
      ack.push(o.id);
    }
    if (changed) { _cache = null; reseg(); }
    if (changed || CLOUD.dirty || first || !d.state) {
      const p = await fetch('/api/state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ state: S, ack }) });
      const pd = await p.json().catch(() => ({})); if (!p.ok) throw new Error(pd.error || 'Erro ' + p.status);
      S.settings.cloudRev = pd.rev; CLOUD.dirty = false; S.settings.cloudAt = Date.now();
    } else S.settings.cloudRev = d.rev;
    persistLocal(); if (changed || first) { render(); if (changed && !first) toast('Atualizei com o que você lançou pelo WhatsApp 🐾'); }
  } catch (e) { if (first) toast('Nuvem: ' + e.message); } finally { CLOUD.busy = false; }
}
A.cloudOn = () => { S.settings.cloud = true; persistLocal(); cloudSync(true); };
A.cloudOff = () => { S.settings.cloud = false; persistLocal(); render(); toast('Nuvem desligada. O WhatsApp para de ver seus dados novos.'); };

/* ===== render raiz ===== */
function render() {
  applyTheme();
  const app = $('#app'), sy = scrollY;
  if (UI.ob) { app.innerHTML = obHtml(); return; }
  if (!S.settings.onboarded && !S.tx.length && !S.accounts.length) { UI.ob = { step: 0, d: { income: 'fixed' } }; app.innerHTML = obHtml(); return; }
  M = analyze();
  const V = { home: vHome, cards: vCards, tx: vLanc, sheet: vSheet, tips: vTips, more: vMore }[UI.view] || vHome;
  app.innerHTML = `<nav class="nav" aria-label="Principal"><div class="brand">${dog('happy', 'sm')}<span>Caramelo</span></div>${NAV.map(([k, l, i]) => `<button data-a="nav" data-v="${k}" class="${UI.view === k ? 'on' : ''}" aria-label="${l}">${ico(i)}<span>${l}</span></button>`).join('')}</nav><main class="wrap">${V(M)}</main><button class="fab" data-a="newTx" aria-label="Novo lançamento">${ico('plus')}<span>Lançar</span></button>`;
  scrollTo(0, sy);
}
if (typeof document !== 'undefined') {
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || !A[el.dataset.a]) return; if (el.tagName === 'BUTTON' && el.type !== 'submit') e.preventDefault(); A[el.dataset.a](el.dataset, el); });
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'obf') { e.preventDefault(); collectOb(); const o = UI.ob; if (o.step === OB.length - 1) obFinish(); else o.step++; render(); scrollTo(0, 0); }
  else if (f.id === 'setf') { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); Object.assign(S.settings, { name: v.name.trim(), income: v.income, theme: v.theme, selic: parseFloat(String(v.selic).replace(',', '.')) || 12, tr: parseFloat(String(v.tr).replace(',', '.')) || 0 }); save(); render(); toast('Ajustes salvos'); }
});
document.addEventListener('input', e => {
  const t = e.target, id = t.id;
  if (id === 'q') { UI.q = t.value; render(); const q = $('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  else if (id.startsWith('s_')) { const s = UI.sim; if (id === 's_desc') s.desc = t.value; if (id === 's_total') s.total = parseMoney(t.value); if (id === 's_n') s.n = clamp(parseInt(t.value) || 1, 1, 48); $('#simres').innerHTML = simResult(); }
  else if (id === 'c_amount') { UI.inv.amount = parseMoney(t.value); $('#cmp').innerHTML = cmpHtml(); }
});
document.addEventListener('change', e => {
  const t = e.target, id = t.id;
  if (id === 's_start') { UI.sim.start = +t.value; $('#simres').innerHTML = simResult(); }
  else if (id === 's_card') { UI.sim.card = t.checked; $('#simres').innerHTML = simResult(); }
  else if (id === 'c_months') { UI.inv.months = +t.value; $('#cmp').innerHTML = cmpHtml(); }
  else if (id === 'impf' && t.files[0]) importFile(t.files[0]);
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'askin') { e.preventDefault(); ask(e.target.value); } if (e.key === 'Escape') closeSheet(); });
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyTheme);
load(); render();
if (S.settings.cloud) cloudSync();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') cloudSync(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
