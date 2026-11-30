# VAZ Agendamento — VAZ Technologies

SaaS comercial multiempresa de agendamentos online para salões de beleza, barbearias, manicures, clínicas de estética e profissionais autônomos (`pt-BR`, moeda BRL, fuso `America/Sao_Paulo`).

## Identidade e Stack

- **Marca:** **VAZ** (destaque principal) + **AGENDAMENTO** (identificação do produto) — paleta azul (`#2563EB`), preto (`#09090B`) e branco (`#FFFFFF`).
- **Stack:** Next.js 16 (App Router + `src/proxy.ts`), React 19, TypeScript 5, Tailwind CSS 4, Lucide Icons, Zod, Supabase (`@supabase/ssr`, `@supabase/supabase-js`) e PWA (`src/app/manifest.ts`).

## Executar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

- **Sem `.env.local`:** o sistema opera em modo demonstração local (dados armazenados apenas no navegador), sem autenticação real ou gravação em PostgreSQL.
- **Com Supabase configurado:** copie `.env.example` para `.env.local`, preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`, e aplique as migrations em ordem (`0001` → `0002` → `0003`). Nunca exponha `SUPABASE_SERVICE_ROLE_KEY` no frontend.

## Verificação

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Módulos e Rotas

- `/` — Landing institucional VAZ Agendamento e apresentação dos planos.
- `/login`, `/cadastro`, `/onboarding` — Autenticação Supabase Auth e criação da empresa.
- `/dashboard`, `/agenda`, `/clientes`, `/profissionais`, `/servicos`, `/financeiro`, `/relatorios`, `/configuracoes` — Painel administrativo multiempresa.
- `/agendar/[slug]` — Página pública mobile-first personalizável (suporta subdomínio `agende.vaztech.com.br/[slug]` via `src/proxy.ts`).
- `/admin` — Administração independente da plataforma VAZ (`platform_admins`, fail-closed).

## Documentação Técnica

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DATABASE_PLAN.md](./DATABASE_PLAN.md)
- [SECURITY.md](./SECURITY.md)
- [ROADMAP.md](./ROADMAP.md)
