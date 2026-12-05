# Plano: Caramelo como controle de cartão de crédito (substituir a planilha)

Documento de orquestração. Quem implementar segue as fases **na ordem**, faz **um commit por fase** no `main` (a Vercel publica sozinha) e só passa para a próxima com os testes da fase passando.

Arquivos principais: `app.js` (front, tudo num arquivo), `styles.css`, `server/sync-core.mjs` (busca na Pluggy), `server/mock-pluggy.mjs` (Pluggy falsa para testes), `api/*.js` (funções da Vercel).

---

## 0. O que o usuário pediu

1. Foco em **cartão de crédito**: fatura do mês e as seguintes, **cada compra**, **separado por banco/cartão**.
2. **Segmento do estabelecimento** de cada compra, pelo nome e/ou CNPJ.
3. **Entradas** das contas correntes, buscadas automaticamente.
4. Incluir **despesas pontuais** e **despesas mensais recorrentes** à mão.
5. Substituir a **planilha financeira**: visão mês a mês.

## 1. Fatos da Pluggy que mudam o desenho (fonte: docs.pluggy.ai/en/llms-full.txt)

| Fato | Consequência no app |
|---|---|
| **Fatura aberta não vem pela API.** `GET /bills?accountId=` só devolve faturas **fechadas ou vencidas**. | A fatura atual e as futuras são **calculadas** pelo app a partir das compras. As fechadas usam o total oficial do `/bills`. |
| Compras da fatura aberta e parcelas futuras vêm com `status: "PENDING"`. | **Hoje o servidor descarta PENDING.** Tem de passar a trazer PENDING de cartão (é a fatura atual). |
| Parcelas futuras: a maioria dos bancos só manda a parcela atual; alguns (BTG, Itaú) mandam as futuras como PENDING. | O app **projeta** as parcelas restantes a partir de `installmentNumber/totalInstallments` e **deduplica** quando o banco mandar a parcela real. |
| `creditCardMetadata.billId` liga a compra à fatura fechada. | Compra com `billId` vai para o mês daquela fatura, sem cálculo. |
| `creditCardMetadata.payeeMCC` = código MCC do estabelecimento (padrão ISO 18245). **Grátis.** | **Principal fonte de segmento** para compras no cartão. |
| `merchant` (nome, CNPJ, CNAE, categoria) exige plano **Pro** pago; `category` da Pluggy só no trial de 15 dias. | Não depender deles. Usar se vierem preenchidos. |
| `paymentData.receiver.documentNumber` traz CNPJ em Pix/boleto/TED da conta corrente. | Para essas saídas, consultar o CNPJ numa base pública (BrasilAPI) e usar o CNAE como segmento. |
| Compras no cartão quase nunca trazem CNPJ. | Para cartão: MCC → regras do usuário → palavras-chave no nome. **Não existe API gratuita confiável de "nome → CNPJ"**; não prometer isso. |
| Pendentes podem sumir e reaparecer perto do fechamento (Itaú, Nubank). | Na sincronização, **reconciliar**: pendente do Pluggy que não veio mais na janela buscada é removido do app. |

Ordem de prioridade do segmento de uma compra:
**regra do usuário > MCC > CNAE (via CNPJ) > `merchant.category`/`category` da Pluggy, se vier > palavras-chave do nome > "Outros (revisar)"**.

---

## Fase 1. Servidor: trazer tudo que o cartão precisa (`server/sync-core.mjs`)

1. Janela de datas: `dateFrom` = `since` (ou 90 dias atrás); `dateTo` = **hoje + 13 meses** (para pegar parcelas futuras datadas no futuro).
2. Em `/v2/transactions`: **manter PENDING para contas de cartão** (`a.type === 'CREDIT'`). Para conta corrente, manter descartando PENDING (são agendamentos).
3. Incluir em cada lançamento: `status`, `billId` (`creditCardMetadata.billId`), `mcc` (`creditCardMetadata.payeeMCC`), `totalAmount` da compra parcelada, `merchant` (se não for null: `name`, `businessName`, `cnpj`, `cnae`, `category`) e, para conta corrente, `cnpj`/`cpf` e nome do recebedor de `paymentData.receiver`, quando houver.
4. Para cada conta de cartão, buscar `GET /bills?accountId=…` (paginação por `page`/`pageSize` ≤ 500) e devolver `bills: [{ pid, acc, dueDate, total, minimum, charges: soma de financeCharges }]`.
5. Devolver também a lista `window: { from, to }` e, por conta, os ids recebidos, para a reconciliação no app.
6. Nova rota `GET /api/cnpj?c=00000000000000` (exige login, mesma checagem do `/api/sync`): consulta `https://brasilapi.com.br/api/cnpj/v1/{cnpj}` e devolve só `{ cnpj, nome, fantasia, cnae, cnaeDescricao }`. Validar 14 dígitos. Criar `api/cnpj.js` e a rota em `route()`.
7. Atualizar `server/mock-pluggy.mjs`: compras PENDING, uma compra com `billId`, MCCs variados (5812 restaurante, 5411 supermercado, 5541 posto, 4121 transporte por app, 5912 farmácia), uma parcela 3/10 sem futuras, um Pix com `paymentData.receiver` CNPJ, e `GET /bills` com duas faturas fechadas.

**Aceite:** com a Pluggy falsa, `/api/sync` devolve pendentes de cartão, `bills`, `mcc`, `billId` e o CNPJ do Pix. Sem login: 401 em `/api/sync` e `/api/cnpj`.

## Fase 2. Modelo de dados e motor de faturas (`app.js`)

1. Campos novos em lançamento: `source: 'pluggy'|'manual'`, `status: 'pending'|'posted'`, `billId`, `mcc`, `cnpj`, `merchant`, `seg` (segmento), `inv` (mês da fatura, `"AAAA-MM"`, quando conhecido), `series` (chave das parcelas).
2. `S.bills = [{ id, pid, cardId, dueDate, total, minimum, charges }]` e `S.rules = [{ match, seg }]` (regras do usuário) e `S.cnpjCache = { [cnpj]: {...} }`.
3. **Mês da fatura** (função única `invoiceMonth(tx, card)`):
   - tem `billId` com fatura conhecida → mês do `dueDate` dessa fatura;
   - senão tem `inv` → usa `inv`;
   - senão regra de fechamento: dia da compra > `closeDay` → fatura do mês seguinte; vencimento no mês do fechamento se `dueDay > closeDay`, senão no mês seguinte (lógica atual de `cashStart`).
   `cashStart()` passa a usar `invoiceMonth()` para cartão.
4. **Parcelas**: ao receber parcela k/N, criar/atualizar uma série (`series` = nome normalizado sem "k/N" + N + valor da parcela + cartão). A parcela real substitui a projetada do mesmo mês; parcelas restantes projetadas nos meses seguintes da fatura, marcadas "prevista".
5. **Upsert** na sincronização (não só "pular se existe"): mesmo `pid` → atualizar status, valor, `billId`, `mcc`. **Reconciliar**: lançamento `source:'pluggy'` e `status:'pending'` de cartão, com data dentro da janela buscada e que não voltou → remover.
6. Fatura fechada: total oficial = `bill.total`. Mostrar diferença entre o total e a soma das compras como "Encargos e ajustes" (IOF, juros).
7. Migração: estado antigo continua abrindo (campos novos opcionais). Manter a dedupe atual.

**Aceite:** teste com a Pluggy falsa mostra faturas fechada, atual e próximas por cartão, com parcelas projetadas sem duplicar após nova sincronização.

## Fase 3. Segmento do estabelecimento

1. `MCC_SEG`: tabela embutida com os MCCs mais comuns e faixas (ex.: 5411 Supermercado, 5812/5814 Restaurante e lanchonete, 5541/5542 Posto, 4121 Transporte por app, 5912 Farmácia, 5311 Lojas de departamento, 5732 Eletrônicos, 4814 Telefonia, 4899 Streaming/TV, 7832 Cinema, 3000–3299 Companhia aérea, 3501–3999 e 7011 Hotel, 5977 Cosméticos, 5651/5691 Vestuário, 8011/8021/8062 Saúde, 8211/8220/8299 Educação, 5200/5211 Casa e construção, 5995 Pet shop, 7997/7941 Academia, 9399 Governo/taxas). Uns 80 códigos e faixas.
2. Segmentos = lista própria (Supermercado, Restaurantes, Delivery, Transporte, Combustível, Saúde e farmácia, Compras, Vestuário, Eletrônicos, Casa, Assinaturas e streaming, Viagem, Educação, Lazer, Pet, Serviços, Impostos e taxas, Outros). Mapear para as categorias atuais para não quebrar orçamento e dicas.
3. Palavras-chave no nome: ampliar `guessCat` (IFD*/IFOOD → Delivery, UBER/99 → Transporte, etc.).
4. CNPJ: se o lançamento tem `cnpj` e não está em `S.cnpjCache`, chamar `/api/cnpj` em segundo plano (no máximo 3 por vez), salvar no cache e mapear o CNAE (2 primeiros dígitos da divisão) para o segmento. Mostrar nome fantasia quando vier.
5. Regra do usuário: ao trocar o segmento de uma compra, perguntar "Aplicar a todas as compras de *NOME*?" → cria `S.rules`. Regras valem para sincronizações futuras.
6. Cada compra mostra de onde veio o segmento (ícone/rótulo pequeno: "pelo código da maquininha", "pelo CNPJ", "pela sua regra", "pelo nome", "revisar").

**Aceite:** compras da Pluggy falsa recebem segmento pelo MCC; o Pix pelo CNAE; trocar o segmento com "aplicar a todas" muda as outras da mesma loja.

## Fase 4. Telas

Navegação nova (6 itens): **Início · Cartões · Lançamentos · Planilha · Caramelo · Mais**. Simulador, reserva, metas, investimentos e orçamento vão para dentro de **Mais** (não remover nada).

1. **Cartões** (tela principal nova):
   - Filtro por banco/cartão em chips: "Todos", "Bradesco Visa Infinite", …
   - Faixa de faturas por mês: fechadas (ícone ✓, total oficial) · **atual** (aberta, "fecha dia X, vence dia Y") · próximas (só parcelas e assinaturas já previstas). A atual vem selecionada.
   - Cabeçalho da fatura: total, vencimento, limite usado (barra), comparação com a média das 3 anteriores.
   - Lista de compras da fatura: nome do estabelecimento, segmento (chip), data, parcela k/N, valor; marca "prevista" e "pendente". Alternar agrupamento: **por data** / **por segmento**.
   - Gráfico de rosca por segmento da fatura selecionada.
   - Tocar numa compra: editar segmento (com "aplicar a todas"), ver detalhes (MCC, CNPJ, banco).
2. **Lançamentos**: abas **Entradas** (vindas das contas correntes + manuais) · **Fixas do mês** (recorrentes manuais, com dia, valor, ativar/pausar) · **Pontuais**. Botão "Lançar" abre o formulário com o tipo da aba já escolhido.
3. **Planilha** (substitui a planilha):
   - Tabela com rolagem horizontal: colunas = mês anterior + atual + 11 próximos; linhas agrupadas: **Entradas** (por origem) · **Cartões** (uma linha por cartão = total da fatura que vence no mês) · **Despesas fixas** (uma linha por item) · **Pontuais** (soma) · **Saldo do mês** · **Saldo acumulado**.
   - Primeira coluna fixa; mês atual destacado; negativos em vermelho; valores previstos em itálico.
   - Tocar numa célula abre o detalhe (compras/itens daquele valor).
   - Botão **Exportar CSV** (funciona no endereço da Vercel; no link de demonstração o download é bloqueado).
4. **Início**: total das faturas que vencem no mês (por cartão), entradas do mês, fixas + pontuais, sobra; próximos vencimentos de fatura; dica do Caramelo.
5. Dicas do Caramelo para cartão: fatura acima da média, segmento que mais cresceu, parcelas comprometendo os próximos meses, limite acima de 80%, compras sem segmento para revisar.

**Aceite (Playwright, celular 400px e desktop 1200px, tema claro e escuro):** sem erros no console; as 6 abas abrem; Cartões mostra faturas fechada/atual/próxima da Pluggy falsa; Planilha soma certo (conferir 1 mês à mão no teste).

## Fase 5. Importar a planilha atual (opcional, depois de validar com o usuário)

Importar CSV da planilha antiga com despesas fixas (nome, dia, valor, categoria) para criar as recorrentes de uma vez. Perguntar ao usuário o formato da planilha antes de fazer.

---

## Regras para quem implementar

- Não colocar chaves nem senhas no código; nada de dado real em teste.
- Valores sempre em centavos inteiros.
- Testar com `server/mock-pluggy.mjs` + `node server/server.mjs` + Playwright (Chromium já instalado).
- Depois de cada fase: commit no `main`, push, e avisar o usuário o que testar no app real (a Pluggy real pode ter campos vazios que a falsa não tem).
- Gerar de novo o arquivo de demonstração do claude.ai (`/home/user/caramelo/caramelo-artifact.html`) só no fim, se o usuário pedir.
