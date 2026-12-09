# Caramelo no WhatsApp

O Caramelo conversa com **você** (e só com você) pelo WhatsApp Business Cloud API, a API oficial da Meta.
Você manda "gastei 45 no mercado" e ele lança no app. Pergunta "fatura" e ele responde com os números do app.
Todo dia de manhã ele avisa de fatura perto de vencer, limite acima de 80% e mês no vermelho.

## Como funciona (e por que precisa da "nuvem")

Os dados do app ficam no navegador. Para o WhatsApp enxergá-los, o app guarda **uma cópia no seu servidor** (Upstash Redis),
protegida pela sua senha. O app continua sendo o dono dos dados: o WhatsApp só **acrescenta** lançamentos numa fila
(`inbox`), e o app incorpora quando você abre. Se você apagar algo no app, some também para o WhatsApp.

## Passo a passo

### 1. Banco de dados (2 min)
Na Vercel: projeto `caramelo-financas` > **Storage** > **Create Database** > **Upstash Redis** (plano gratuito) > conecte ao projeto.
Isso cria `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` (ou `KV_REST_API_URL`/`KV_REST_API_TOKEN`, também aceitos).

### 2. App na Meta (10 min)
1. Entre em **developers.facebook.com** > **Meus apps** > **Criar app** > tipo **Empresa** (Business).
2. Adicione o produto **WhatsApp**. A Meta cria um **número de teste** gratuito e um *ID do número de telefone* (`WA_PHONE_ID`).
3. Em **WhatsApp > Configuração da API**, adicione o **seu número pessoal** em "Para" (destinatários) e confirme o código recebido.
   No modo de teste o Caramelo só consegue falar com números cadastrados ali, o que é exatamente o que você quer.
4. Em **Configurações do app > Básico**, copie a **Chave secreta do app** (`WA_APP_SECRET`).
5. Token permanente (o de teste expira em 24 h): **business.facebook.com > Configurações > Usuários > Usuários do sistema** >
   crie um usuário **Admin**, atribua o app, gere o token com as permissões `whatsapp_business_messaging` e
   `whatsapp_business_management` e copie (`WA_TOKEN`).

### 3. Variáveis na Vercel (Settings > Environment Variables)
| Variável | Valor |
|---|---|
| `WA_TOKEN` | o token permanente |
| `WA_PHONE_ID` | ID do número de telefone |
| `WA_APP_SECRET` | chave secreta do app |
| `WA_VERIFY_TOKEN` | um texto que você inventa (20+ caracteres) |
| `WA_OWNER` | seu número, só dígitos, com 55 e DDD (ex.: `5511999998888`) |
| `CRON_SECRET` | texto aleatório de 20+ caracteres (autoriza o aviso diário) |
| `ANTHROPIC_API_KEY` | (opcional) para ler foto de comprovante |

Faça **Redeploy** depois de salvar.

### 4. Webhook
Na Meta: **WhatsApp > Configuração** > **Webhook** > Editar:
- URL de retorno: `https://SEU-APP.vercel.app/api/whatsapp`
- Token de verificação: o mesmo `WA_VERIFY_TOKEN`
- Depois de verificar, **assine o campo `messages`**.

### 5. Ligar no app
No app: **Mais > Ajustes > Nuvem e WhatsApp > Ativar nuvem** (peça a senha se for preciso).
Mande **oi** para o número de teste no WhatsApp. Ele responde com a ajuda.

### 6. Avisos automáticos (opcional, mas recomendado)
O WhatsApp só deixa uma empresa escrever primeiro **dentro de 24 h da sua última mensagem**. Fora disso, só com um **modelo
(template) aprovado**. Crie um em **WhatsApp > Modelos de mensagem**:
- Categoria: **Utilitário**, idioma **Português (BR)**, nome `caramelo_aviso`
- Corpo: `Caramelo avisa: {{1}}`
Depois de aprovado (costuma levar minutos), defina `WA_TEMPLATE=caramelo_aviso` e faça redeploy.
O cron roda todo dia às 8h (horário de Brasília) e só manda se houver algo a avisar.

## O que dá para mandar
- `gastei 45 no mercado` · `paguei 120 de luz ontem` · `comprei tênis 300 em 3x no visa` · `recebi 1200 de freela`
- 📷 foto de nota ou comprovante (precisa de `ANTHROPIC_API_KEY`; ele mostra o que leu e você confirma com **sim**)
- `fatura` · `resumo` · `quanto sobra?` · `posso comprar 800 em 4x?` · `dica`
- `desfazer` apaga o último lançamento feito pelo WhatsApp

## Segurança
- Só o número em `WA_OWNER` é atendido; qualquer outro é ignorado em silêncio.
- Toda chamada do WhatsApp é conferida pela **assinatura** (`X-Hub-Signature-256`) com `WA_APP_SECRET`.
- A cópia dos dados só é lida/escrita com a **sessão do app** (cookie assinado), e o aviso diário exige `CRON_SECRET`.
- Nada de chaves no código. As mensagens passam pelos servidores da Meta; não mande senhas ou números de cartão por lá.
- A foto vai para a API da Anthropic só para ler o valor; o app não guarda a imagem.
- Limite da cópia na nuvem: 900 KB (cabe vários anos de lançamentos).
