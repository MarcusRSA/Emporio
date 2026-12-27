# Empório Paulistano

Loja de queijos e vinhos: site responsivo que também pode ser instalado no celular como app (PWA). Angular 17.

## Rodando

```bash
npm install
npm start          # http://localhost:4200
npm test           # testes das regras da loja (precisa de Chrome; CHROME_BIN aponta para outro navegador)
npm run build      # gera dist/loja2025/browser
```

## Instalar como app

Publique a pasta `dist/loja2025/browser` em um host com HTTPS (Vercel, Netlify etc.), com todas as rotas redirecionando para `index.html`. No celular, abra o site e use "Adicionar à tela inicial". O modo offline só existe na build de produção.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/app/core` | catálogo, carrinho, conta, pedido e validações |
| `src/app/pages` | telas |
| `src/app/shared` | componentes reutilizados |
| `src/assets/img` | logo e ilustrações (geradas por `node scripts/gerar-imagens.mjs`) |

Para mudar produtos e preços, edite `src/app/core/catalogo.ts`. A imagem de cada produto é `src/assets/img/p/<id>.svg`.

## O que é demonstração

- Não há servidor: contas, endereços e pedidos ficam no `localStorage` do navegador.
- PIX e cartão não cobram nada. Do cartão são guardados apelido, titular, validade e os 4 últimos dígitos.
- Login com Google, Facebook e X ainda não está ligado.

Antes de vender de verdade são necessários um backend com autenticação, um provedor de pagamento e verificação de idade.
