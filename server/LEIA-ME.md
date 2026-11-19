# Caramelo na Vercel, com login e conexão Meu Pluggy

O app é estático. Duas funções em `api/` guardam as chaves da Pluggy e só respondem a quem fez login com a sua senha.

## Antes: Meu Pluggy
1. Conecte seus bancos em https://meu.pluggy.ai.
2. No https://dashboard.pluggy.ai inclua o conector MeuPluggy, crie uma Development Application e copie `client_id` e `client_secret`.
3. Abra a aplicação Demo, autorize o MeuPluggy (uma vez por banco) e anote o id de cada conexão.
Referência: https://github.com/pluggyai/meu-pluggy

## Publicar na Vercel
1. Suba a pasta `caramelo` para um repositório **privado** no GitHub (o `.gitignore` já exclui o `.env`).
2. Na Vercel: Add New > Project > importe o repositório (sem framework, sem build).
3. Em Settings > Environment Variables, crie (marque Production):
   - `PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET`
   - `ITEM_IDS` (ids separados por vírgula)
   - `APP_PASSWORD` (sua senha, 12+ caracteres)
   - `SESSION_SECRET` (32+ caracteres aleatórios, ex.: `openssl rand -hex 32`)
4. Deploy. Abra o endereço no celular, vá em Mais > Ajustes > Conexão com os bancos, digite a senha, toque em Entrar e depois em Sincronizar agora.

## Segurança
- As chaves ficam só nas variáveis de ambiente, nunca no código nem no navegador.
- O login cria um cookie assinado, HttpOnly, Secure e SameSite=Strict. Sem ele, `/api/sync` responde 401.
- Os dados financeiros ficam no navegador do seu aparelho (como antes). O servidor só repassa o que a Pluggy entrega, sem guardar nada.
- O app em si (HTML/JS) é público, mas não contém dados nem chaves.
- Para revogar: Meu Pluggy ou área de Open Finance do banco. Para trocar a senha, mude `APP_PASSWORD` e `SESSION_SECRET` e faça redeploy.

## Testar no computador
    cp server/.env.example server/.env   # preencha
    node server/server.mjs               # http://localhost:8787
