// Pluggy simulada, só para testar a integração localmente.
import http from 'node:http';
const day = n => new Date(Date.now() - n * 864e5).toISOString();
const accs = { it1: [{ id: 'a1', type: 'BANK', name: 'Conta Corrente', balance: 2345.67 }, { id: 'c1', type: 'CREDIT', name: 'Mastercard', balance: -1200, creditData: { creditLimit: 8000, balanceCloseDate: '2026-11-05T00:00:00Z', balanceDueDate: '2026-11-12T00:00:00Z' } }] };
const txs = {
  a1: [{ id: 't1', description: 'Salário Empresa X', amount: 5200, type: 'CREDIT', date: day(10), status: 'POSTED' }, { id: 't2', description: 'Pix Mercado Extra', amount: -312.4, type: 'DEBIT', date: day(3), status: 'POSTED' }, { id: 't3', description: 'Pagamento de fatura', amount: -900, type: 'DEBIT', date: day(8), status: 'POSTED' }, { id: 't4', description: 'Compra pendente', amount: -10, type: 'DEBIT', date: day(0), status: 'PENDING' }, { id: 't13', description: 'Pix Padaria Boa', amount: -25, type: 'DEBIT', date: day(1), status: 'POSTED', paymentData: { receiver: { name: 'Padaria Boa LTDA', documentNumber: { type: 'CNPJ', value: '00000000000191' } } } }],
  c1: [{ id: 't5', description: 'iFood *Pizza', amount: 85.5, type: 'DEBIT', date: day(2), status: 'POSTED', creditCardMetadata: { payeeMCC: '5812' } },
    { id: 't8', description: 'Supermercado Pão', amount: 230.1, type: 'DEBIT', date: day(1), status: 'PENDING', creditCardMetadata: { payeeMCC: '5411' } },
    { id: 't9', description: 'Posto Shell', amount: 180, type: 'DEBIT', date: day(1), status: 'PENDING', creditCardMetadata: { payeeMCC: '5541' } },
    { id: 't10', description: 'Uber *Trip', amount: 32.9, type: 'DEBIT', date: day(0), status: 'PENDING', creditCardMetadata: { payeeMCC: '4121' } },
    { id: 't11', description: 'Drogaria Rosa', amount: 64.2, type: 'DEBIT', date: day(12), status: 'POSTED', creditCardMetadata: { payeeMCC: '5912', billId: 'b2' } },
    { id: 't12', description: 'Curso Online 3/10', amount: 99, type: 'DEBIT', date: day(0), status: 'PENDING', creditCardMetadata: { installmentNumber: 3, totalInstallments: 10, totalAmount: 990 } }, { id: 't6', description: 'Notebook Dell 4/12', amount: 389, type: 'DEBIT', date: day(5), status: 'POSTED', creditCardMetadata: { installmentNumber: 4, totalInstallments: 12 } }, { id: 't7', description: 'Notebook Dell 3/12', amount: 389, type: 'DEBIT', date: day(35), status: 'POSTED', creditCardMetadata: { installmentNumber: 3, totalInstallments: 12 } }],
};
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), send = (o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    if (u.pathname === '/api/cnpj/v1/00000000000191') return send({ razao_social: 'PADARIA BOA LTDA', nome_fantasia: 'Padaria Boa', cnae_fiscal: 4712100, cnae_fiscal_descricao: 'Minimercados' });
    if (u.pathname.startsWith('/api/cnpj/v1/')) return send({}, 404);
    if (u.pathname === '/auth') { const b = JSON.parse(body || '{}'); return b.clientId === 'cid' && b.clientSecret === 'sec' ? send({ apiKey: 'KEY' }) : send({ message: 'no' }, 403); }
    if (req.headers['x-api-key'] !== 'KEY') return send({}, 401);
    if (u.pathname === '/items/it1') return send({ id: 'it1', connector: { name: 'Banco Teste' } });
    if (u.pathname === '/accounts') return send({ results: accs[u.searchParams.get('itemId')] || [] });
    if (u.pathname === '/transactions') return send({ code: 410, codeDescription: 'ENDPOINT_DEPRECATED' }, 410);
    if (u.pathname === '/v2/transactions') return send({ next: null, results: txs[u.searchParams.get('accountId')] || [] });
    if (u.pathname === '/bills') return send({ total: 2, totalPages: 1, page: 1, results: [{ id: 'b1', dueDate: '2026-10-12T00:00:00Z', totalAmount: 1500.3, minimumPaymentAmount: 225, financeCharges: [{ type: 'IOF', amount: 3.2 }] }, { id: 'b2', dueDate: '2026-11-12T00:00:00Z', totalAmount: 980, minimumPaymentAmount: 147, financeCharges: [] }] });
    if (u.pathname === '/investments') return send({ results: [{ id: 'i1', name: 'CDB Liquidez', balance: 1500.5, amount: 1400 }] });
    send({}, 404);
  });
}).listen(9911);
