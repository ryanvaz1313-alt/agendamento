# Arquitetura — VAZ Agendamento (VAZ Technologies)

## 1. Identidade e Posicionamento

- **Marca principal:** **VAZ** (em destaque tipográfico e visual)
- **Produto:** **AGENDAMENTO** (identificação complementar menor)
- **Público-alvo:** Salões de beleza, barbearias, manicures, clínicas de estética, profissionais autônomos e negócios com hora marcada.
- **Paleta oficial:**
  - Cor principal: Azul (`#2563EB` / `#1D4ED8`)
  - Cores de apoio: Preto (`#09090B`) e Branco (`#FFFFFF`) com escalas neutras (`zinc` / `slate`)
- **Direção de UX/UI:** Minimalismo funcional, tipografia limpa, alto contraste, espaçamento generoso, estados vazios e de carregamento explícitos, mobile-first (referências de qualidade: Linear, Stripe, Vercel, Apple).

---

## 2. Stack e Dependências

### Já instaladas e auditadas
- **Next.js `16.4.6`** (App Router, Server Components, Server Actions, `src/proxy.ts`)
- **React `19.3.0`** e **React DOM `19.3.0`**
- **TypeScript `5.x`** (strict mode)
- **Tailwind CSS `4.x`** + `@tailwindcss/postcss`
- **Lucide React `1.83.0`** (iconografia consistente)
- **Supabase (`@supabase/ssr` `0.12.7`, `@supabase/supabase-js` `2.119.2`)**

### Dependências planejadas para próximas etapas
- **`zod`** (Etapa 2): validação estrita de payloads em Server Actions, Route Handlers e entrada pública.
- **PWA nativo do Next.js** (Etapa 4): `src/app/manifest.ts` + ícones estáticos e metadados Apple/Android sem dependência externa pesada.
- **Testes automatizados** (Etapa 5): `node:test` nativo do Node 22 para regras de domínio e testes de integração/concorrência contra Supabase/PostgreSQL.

---

## 3. Arquitetura Multiempresa e Fluxo de Requisição

1. **Subdomínio e roteamento público (`src/proxy.ts`)**
   - Atualiza sessão Supabase Auth via cookies no servidor.
   - Suporta acesso público via `agende.vaztech.com.br/[slug]` (reescrita transparente para `/agendar/[slug]`) além do acesso direto `/agendar/[slug]`.
2. **Isolamento de Tenant (`src/lib/tenant/`)**
   - O usuário autenticado nunca escolhe livremente um `estabelecimento_id` via parâmetro de cliente sem validação.
   - A camada server-side resolve o vínculo ativo na tabela `membros_estabelecimento` (`proprietario`, `gerente`, `profissional`, `recepcao`) e valida permissões no servidor.
   - O PostgreSQL reforça o isolamento por **Row Level Security (RLS)** em todas as tabelas de negócio.
3. **Motor de Agendamento e Concorrência (`src/modules/agendamento/` + PostgreSQL)**
   - O cálculo de disponibilidade considera: expediente da empresa, expediente do profissional, pausas, bloqueios, duração + buffer do serviço, antecedência mínima, janela máxima futura e fuso horário da empresa.
   - A confirmação final nunca confia apenas no frontend: executa RPC transacional no PostgreSQL protegida por constraint de exclusão temporal (`btree_gist`) e lock transacional, impedindo agendamentos simultâneos duplicados.
4. **Administração da Plataforma VAZ (`src/app/admin` + `src/lib/admin/`)**
   - Área totalmente separada dos tenants, autorizada via allowlist `platform_admins` (fail-closed) com logs obrigatórios de auditoria.
5. **Preparação para WhatsApp Cloud API (`src/modules/whatsapp/`)**
   - Arquitetura desacoplada baseada em eventos de agendamento (confirmação, lembrete 24h, cancelamento, remarcação), consentimento explícito do cliente, controle de consumo mensal por plano e tabela de logs de envio/falha. Nenhuma integração paga é ativada sem autorização.

---

## 4. Estrutura de Pastas Alvo

```text
/home/pirata/agendamento
├── ARCHITECTURE.md
├── DATABASE_PLAN.md
├── SECURITY.md
├── ROADMAP.md
├── README.md
├── .env.example
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── eslint.config.mjs
├── public/
│   └── icons/                    # Ícones PWA (192x192, 512x512)
├── supabase/
│   └── migrations/
│       ├── 0001_initial_agendamento.sql
│       ├── 0002_auth_tenant_concurrency.sql
│       ├── 0003_plans_finance_whatsapp_admin.sql
│       └── ...
└── src/
    ├── proxy.ts                  # Refresh de sessão Supabase + roteamento de subdomínio público
    ├── app/
    │   ├── manifest.ts           # Manifesto PWA instalável
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx              # Landing institucional VAZ Agendamento / entrada
    │   ├── (auth)/
    │   │   ├── login/page.tsx
    │   │   ├── cadastro/page.tsx
    │   │   └── onboarding/page.tsx
    │   ├── (dashboard)/
    │   │   ├── layout.tsx        # Shell autenticado do painel administrativo
    │   │   ├── dashboard/page.tsx
    │   │   ├── agenda/page.tsx
    │   │   ├── clientes/page.tsx
    │   │   ├── profissionais/page.tsx
    │   │   ├── servicos/page.tsx
    │   │   ├── financeiro/page.tsx
    │   │   ├── relatorios/page.tsx
    │   │   └── configuracoes/page.tsx
    │   ├── agendar/
    │   │   └── [slug]/page.tsx   # Página pública personalizada da empresa
    │   ├── admin/                # Painel exclusivo VAZ Technologies
    │   │   ├── layout.tsx
    │   │   ├── page.tsx
    │   │   ├── empresas/page.tsx
    │   │   └── planos/page.tsx
    │   └── actions/              # Server Actions validadas com Zod
    ├── components/
    │   ├── brand/                # Logotipo VAZ Agendamento e identidade visual
    │   └── ui/                   # Componentes reutilizáveis (botões, modais, estados vazios)
    ├── lib/
    │   ├── supabase/             # config.ts, client.ts, server.ts
    │   ├── tenant/               # Resolução de usuário, empresa ativa e RBAC
    │   ├── admin/                # Autorização fail-closed da plataforma VAZ
    │   └── validation/           # Schemas Zod compartilhados
    └── modules/
        ├── agendamento/          # Motor de slots, validação temporal e serviços
        ├── empresas/             # Horários de funcionamento, personalização e políticas
        ├── profissionais/        # Equipe, especialidades e escalas individuais
        ├── servicos/             # Catálogo, duração, buffer e vínculo com profissionais
        ├── clientes/             # CRM básico, histórico e consentimento WhatsApp
        ├── financeiro/           # Lançamentos, recebimentos e pendências
        ├── relatorios/           # Agregações de desempenho e recorrência
        ├── whatsapp/             # Contratos da Cloud API, fila lógica e logs
        └── assinaturas/          # Catálogo de planos (ESSENCIAL, PROFISSIONAL, EQUIPE) e cotas
```
