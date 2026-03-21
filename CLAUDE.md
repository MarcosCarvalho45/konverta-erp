# ERP Konverta Comercial

ERP web integrado ao F360 Finanças e Itaú API. Stack: Next.js 16 App Router, TypeScript, Tailwind CSS v4, Prisma 7 (SQLite → PostgreSQL em prod).

## Estrutura
- `src/app/` — páginas e API routes (App Router)
- `src/lib/` — service layers (f360.ts, itau.ts, db.ts, utils.ts)
- `src/components/` — componentes reutilizáveis
- `src/generated/prisma/` — Prisma client gerado (não editar)

## Regra de ouro
Credenciais (F360 token, Itaú mTLS) NUNCA chegam ao frontend. Toda comunicação com APIs externas passa pelas API Routes do Next.js.

## Prisma 7
- Usar `provider = "prisma-client"` e `output = "../src/generated/prisma"` no schema
- Não usar `url` no datasource do schema — vai no `prisma.config.ts`
- Importar de `@/generated/prisma/client`
- Para SQLite: usar `@libsql/client` + `@prisma/adapter-libsql`

## Convenções
- Português nos nomes de páginas/UI, inglês nas funções/tipos TypeScript
- `fmt()` para moeda BRL, `fmtDate()` para datas no padrão brasileiro
- Tailwind CSS puro (sem CSS modules), componentes server por padrão
- `'use client'` apenas quando necessário (interatividade)
- Validação com Zod em todas as API routes

## Comandos
```bash
npm run dev              # localhost:3000
npx prisma studio        # visualizar banco
npx prisma migrate dev   # criar migração
npx prisma generate      # regenerar client
```
