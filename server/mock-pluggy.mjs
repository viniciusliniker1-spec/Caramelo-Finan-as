// Pluggy simulada, só para testar a integração localmente.
import http from 'node:http';
const day = n => new Date(Date.now() - n * 864e5).toISOString();
const accs = { it1: [{ id: 'a1', type: 'BANK', name: 'Conta Corrente', balance: 2345.67 }, { id: 'c1', type: 'CREDIT', name: 'Mastercard', balance: -1200, creditData: { creditLimit: 8000, balanceCloseDate: '2026-11-05T00:00:00Z', balanceDueDate: '2026-11-12T00:00:00Z' } }] };
const txs = {
  a1: [{ id: 't1', description: 'Salário Empresa X', amount: 5200, type: 'CREDIT', date: day(10), status: 'POSTED' }, { id: 't2', description: 'Pix Mercado Extra', amount: -312.4, type: 'DEBIT', date: day(3), status: 'POSTED' }, { id: 't3', description: 'Pagamento de fatura', amount: -900, type: 'DEBIT', date: day(8), status: 'POSTED' }, { id: 't4', description: 'Compra pendente', amount: -10, type: 'DEBIT', date: day(0), status: 'PENDING' }],
  c1: [{ id: 't5', description: 'iFood *Pizza', amount: 85.5, type: 'DEBIT', date: day(2), status: 'POSTED' }, { id: 't6', description: 'Notebook Dell 4/12', amount: 389, type: 'DEBIT', date: day(5), status: 'POSTED', creditCardMetadata: { installmentNumber: 4, totalInstallments: 12 } }, { id: 't7', description: 'Notebook Dell 3/12', amount: 389, type: 'DEBIT', date: day(35), status: 'POSTED', creditCardMetadata: { installmentNumber: 3, totalInstallments: 12 } }],
};
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), send = (o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    if (u.pathname === '/auth') { const b = JSON.parse(body || '{}'); return b.clientId === 'cid' && b.clientSecret === 'sec' ? send({ apiKey: 'KEY' }) : send({ message: 'no' }, 403); }
    if (req.headers['x-api-key'] !== 'KEY') return send({}, 401);
    if (u.pathname === '/items/it1') return send({ id: 'it1', connector: { name: 'Banco Teste' } });
    if (u.pathname === '/accounts') return send({ results: accs[u.searchParams.get('itemId')] || [] });
    if (u.pathname === '/transactions') return send({ code: 410, codeDescription: 'ENDPOINT_DEPRECATED' }, 410);
    if (u.pathname === '/v2/transactions') return send({ next: null, results: txs[u.searchParams.get('accountId')] || [] });
    if (u.pathname === '/investments') return send({ results: [{ id: 'i1', name: 'CDB Liquidez', balance: 1500.5, amount: 1400 }] });
    send({}, 404);
  });
}).listen(9911);
