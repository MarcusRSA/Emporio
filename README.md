# Empório Paulistano

Loja de queijos e vinhos com painel do lojista. Site responsivo, instalável no celular como app (PWA). Angular 17 + Supabase.

## Dois modos

- **Demonstração** (padrão): `src/config.json` vazio. Tudo fica no navegador e nada é cobrado. Serve para mostrar o produto.
- **Loja real**: `src/config.json` preenchido com um projeto Supabase. Contas, pedidos, produtos e configurações ficam no banco, e existe o painel em `/admin`.

## Rodando

```bash
npm install
npm start          # http://localhost:4200
npm test           # testes das regras da loja (CHROME_BIN aponta para outro navegador)
npm run build      # gera dist/loja2025/browser
```

## Montar a loja de um cliente

1. Crie um projeto em [supabase.com](https://supabase.com) (um por cliente).
2. No **SQL Editor**, execute `supabase/migrations/20261227000000_loja.sql` depois `supabase/migrations/20261227010000_cartao.sql` e `supabase/seed.sql` (catálogo inicial; pule se o cliente for cadastrar tudo do zero, mas mantenha o `insert` da tabela `loja`).
3. Em **Project Settings → API**, copie a URL e a chave *publishable/anon* para `src/config.json`. Essa chave é pública. **Nunca** use a chave *secret/service_role* aqui.
4. Publique na Vercel ou na Netlify (os arquivos `vercel.json` e `netlify.toml` já estão prontos).
5. Em **Authentication → URL Configuration**, coloque o endereço do site em *Site URL*.
6. O dono cria a conta dele no próprio site. Depois, no SQL Editor:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'email-do-dono@exemplo.com';
   ```
7. Ele entra, abre **Perfil → Painel da loja** e preenche dados, chave Pix, frete e produtos.

### Personalização

- Nome, contato, cidade, frete e área de entrega: painel, aba **Loja**.
- Produtos, preços e fotos: painel, aba **Produtos**.
- Cores e fontes: variáveis no início de `src/styles.css`.
- Logo e ícones: `src/assets/img/` e `src/assets/icons/`. Textos da capa: `src/app/pages/loja.ts`. Nome do app instalado: `src/manifest.webmanifest`.

## Cartão no site (Mercado Pago)

Sem estes passos a loja oferece só Pix.

1. Rode `supabase/migrations/20261227010000_cartao.sql` no **SQL Editor** (uma vez).
2. Em [Suas integrações](https://www.mercadopago.com.br/developers/panel/app), crie uma aplicação e copie a **Public Key** e o **Access Token** de teste.
3. No Supabase, **Edge Functions → Deploy a new function → Via Editor**: nome `pagamento`, cole `supabase/functions/pagamento/index.ts` e publique. Nos detalhes da função, **desligue "Verify JWT"**.
4. Em **Edge Functions → Secrets**, crie `MP_ACCESS_TOKEN` com o Access Token. Ele é secreto: nunca vai para o código, o painel da loja ou o chat.
5. No painel da loja, aba **Loja**, cole a Public Key.

Para testar, use os [cartões de teste](https://www.mercadopago.com.br/developers/pt/docs/your-integrations/test/cards): nome `APRO` aprova, `FUND` recusa por falta de limite, CPF 12345678909. Antes de vender, troque as duas chaves pelas de produção.

O cliente pode cancelar até a loja começar a preparar. Pedido no cartão é estornado automaticamente; no Pix já pago, a loja devolve por fora.

## Testar o banco no computador

Precisa de Docker. Este comando não é necessário para usar o Supabase na nuvem.

```bash
npx supabase start
SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_KEY=... node scripts/testar-banco.mjs
```

As chaves locais aparecem em `npx supabase status`.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/app/core` | catálogo, carrinho, conta, pedido, banco e validações |
| `src/app/pages` | telas, incluindo `admin.ts` |
| `supabase/` | estrutura do banco, regras de acesso e catálogo inicial (`node scripts/gerar-seed.mjs`) |

## Segurança

O total do pedido é calculado no banco, cada cliente só vê os próprios dados e só quem está na tabela `admins` altera a loja. O site não recebe número de cartão no modo real.

## Ainda falta

- Pix automático: o Pix é pela chave da loja e o dono confirma o recebimento no painel.
- Recuperação de senha e login com Google.
- Aviso de pedido novo (o painel precisa ser atualizado).
- Controle de estoque e cobrança da assinatura do clube.
- A verificação de idade é só uma pergunta; a entrega deve conferir o documento.
