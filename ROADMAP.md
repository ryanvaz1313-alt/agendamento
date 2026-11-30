# Plano de Desenvolvimento por Etapas — VAZ Agendamento

## Estado Atual (Auditoria Inicial)
O diretório `/home/pirata/agendamento` foi iniciado com um protótipo base (`Next.js 16`, `React 19`, `TypeScript`, `Tailwind CSS 4`, `@supabase/ssr`, `Lucide`).
- **O que já funciona localmente:** motor inicial de slots ([slots.ts](./src/modules/agendamento/slots.ts)), 5 testes unitários ([slots.test.ts](./src/modules/agendamento/slots.test.ts)) e protótipo navegável em memória/localStorage.
- **O que precisa evoluir nas próximas etapas:** migração para identidade oficial **VAZ Agendamento** (azul + preto + branco), banco de dados completo com concorrência transacional (`btree_gist`), autenticação real, multiempresa, área administrativa completa, página pública `/agendar/[slug]`, módulo financeiro, relatórios, PWA, planos/cotas e painel Admin VAZ.

---

## ETAPA 1 — Auditoria e Planejamento (Atual)
- [x] Auditoria de ambiente (`Node v22.23.5`, `npm 10.9.9`, `Git 2.53.0`; sem `supabase` CLI / `psql` / `docker` locais).
- [x] Auditoria do repositório e dependências.
- [x] Definição de arquitetura, modelagem de banco, segurança e estrutura de pastas.
- [x] Inicialização do repositório Git com commits por etapa.

## ETAPA 2 — Fundação
- [ ] Identidade visual oficial **VAZ Agendamento** (azul principal, preto e branco, design system base).
- [ ] Validação de entrada com `zod` e `src/proxy.ts` (Next.js 16).
- [ ] Migrations SQL endurecidas (`0001` revisada + `0002` auth, multiempresa, horários da empresa, constraint `btree_gist` anti-concorrência e RPCs atômicas).
- [ ] Autenticação (`/login`, `/cadastro`, `/onboarding` criando empresa e proprietário).
- [ ] Camada `src/lib/tenant/` com resolução server-side da empresa ativa e RBAC.

## ETAPA 3 — Funcionalidades Principais
- [ ] CRUD completo de **Profissionais** (foto/avatar, especialidade, serviços vinculados, disponibilidade semanal e status).
- [ ] CRUD completo de **Serviços** (duração, buffer/intervalo adicional, preço em centavos, profissionais habilitados).
- [ ] CRUD e histórico de **Clientes** (telefone/WhatsApp, última visita, contagem, observações e consentimento).
- [ ] **Agenda** completa no painel (diária, semanal, mensal, filtro por profissional, criar/editar/cancelar/remarcar e bloqueios).
- [ ] **Página pública `/agendar/[slug]`** (personalizável, "primeiro disponível" ou escolha de profissional, aceite de comunicação, validação final no servidor).

## ETAPA 4 — Painel, Financeiro, Relatórios e PWA
- [ ] **Dashboard** com indicadores reais (hoje, próximos, pendentes, cancelamentos, clientes e faturamento estimado).
- [ ] **Financeiro** (receitas, realizados, recebidos, pendentes e filtro por período).
- [ ] **Relatórios** (volume por período, serviços mais procurados, ranking de profissionais, taxa de cancelamento, recorrência).
- [ ] **Configurações** (identidade da empresa, logotipo, capa, cor primária, expediente, políticas, antecedência mínima e tempo máximo).
- [ ] **PWA instalável** (`manifest.ts`, ícones, metadados e responsividade mobile-first revisada).

## ETAPA 5 — Testes e Endurecimento
- [ ] Testes unitários e de integração para motor de disponibilidade, cancelamento e remarcação.
- [ ] Testes de concorrência (simulação de agendamentos simultâneos no mesmo slot).
- [ ] Testes de autenticação, RBAC e isolamento multiempresa.
- [ ] Auditoria de responsividade em viewport mobile e desktop.

## ETAPA 6 — Preparação Comercial e Produção
- [ ] Planos **ESSENCIAL** (1 prof), **PROFISSIONAL** (até 3 profs) e **EQUIPE** (até 10 profs) com enforcement no backend/banco.
- [ ] Arquitetura de **WhatsApp Cloud API** (configurações, consentimento, controle de consumo e logs, sem contratação paga automática).
- [ ] **Administração da Plataforma VAZ** (`/admin`) isolada e fail-closed (`platform_admins`, empresas, planos, suspensão/reativação e auditoria).
- [ ] Documentação final de implantação e checklist de produção.
