# AgendaFácil — Sistema de Agendamento de Serviços

Sistema web de agendamento com hora marcada para estabelecimentos de serviços (clínicas, barbearias, salões e estética), em português brasileiro (`pt-BR`), moeda BRL e fuso `America/Sao_Paulo`.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript 5
- **Estilização:** Tailwind CSS v4 + Lucide Icons
- **Banco e Autenticação:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) + PostgreSQL com RLS

## Como rodar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`. Sem `.env.local`, o sistema roda em **modo demonstração local** (sem gravação em banco), permitindo testar o fluxo completo de agendamento online, cálculo de horários livres e painel da agenda.

## Verificação

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Estrutura inicial

```text
src/
  app/
    page.tsx              Visão geral e atalhos principais
    agendar/page.tsx      Fluxo de agendamento online para clientes
    agenda/page.tsx       Painel diário de atendimentos e status
    servicos/page.tsx     Catálogo de serviços, profissionais e horários
  components/
    Navbar.tsx            Navegação principal
    DemoBanner.tsx        Aviso de modo demonstração sem Supabase
  lib/
    supabase/             Configuração e clientes SSR/browser
  modules/
    agendamento/
      types.ts            Tipos do domínio de agendamento
      slots.ts            Motor de geração de horários e conflitos
      slots.test.ts       Testes unitários (node:test)
      demo-data.ts        Dados iniciais de demonstração
supabase/
  migrations/
    0001_initial_agendamento.sql   Schema multiempresa e políticas RLS iniciais
```

## Próximos passos sugeridos

1. Criar projeto no Supabase, aplicar `supabase/migrations/0001_initial_agendamento.sql` e preencher `.env.local` com base no `.env.example`.
2. Criar RPC ou Server Action pública segura para reserva online com lock/validação contra conflito de horário no PostgreSQL.
3. Adicionar login/cadastro para equipe e cadastro editável de serviços, profissionais e bloqueios.
