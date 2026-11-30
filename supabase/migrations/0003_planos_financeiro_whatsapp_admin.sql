-- Etapa 6/Base: Planos, Financeiro, WhatsApp Cloud API (preparo), Auditoria e Admin VAZ

-- 1. Financeiro
create type public.status_financeiro as enum (
  'pendente',
  'pago',
  'cancelado',
  'estornado'
);

create table if not exists public.lancamentos_financeiros (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  agendamento_id uuid references public.agendamentos(id) on delete set null,
  descricao text not null,
  valor_centavos integer not null check (valor_centavos >= 0),
  status public.status_financeiro not null default 'pendente',
  forma_pagamento text,
  vencimento_em date not null default current_date,
  pago_em timestamptz,
  observacoes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_financeiro_estab_status
  on public.lancamentos_financeiros (estabelecimento_id, status, vencimento_em);

alter table public.lancamentos_financeiros enable row level security;

create policy "membros gerenciam lancamentos financeiros"
  on public.lancamentos_financeiros for all
  using (public.usuario_pertence_estabelecimento(estabelecimento_id))
  with check (public.usuario_pertence_estabelecimento(estabelecimento_id));

-- 2. Catálogo de Planos e Assinaturas
create table if not exists public.planos (
  codigo text primary key,
  nome text not null,
  descricao text not null,
  limite_profissionais integer not null check (limite_profissionais > 0),
  limite_mensagens_mes integer not null check (limite_mensagens_mes >= 0),
  recursos jsonb not null default '{}'::jsonb,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.planos (codigo, nome, descricao, limite_profissionais, limite_mensagens_mes, recursos)
values
  ('essencial', 'Essencial', 'Para autônomos e atendimento individual.', 1, 100, '{"relatorios": false, "financeiro": "nenhum", "permissoes_equipe": false, "personalizacao": "basica"}'::jsonb),
  ('profissional', 'Profissional', 'Para pequenos negócios em crescimento.', 3, 500, '{"relatorios": true, "financeiro": "basico", "permissoes_equipe": false, "personalizacao": "intermediaria"}'::jsonb),
  ('equipe', 'Equipe', 'Para salões, clínicas e barbearias estruturadas.', 10, 2000, '{"relatorios": true, "financeiro": "avancado", "permissoes_equipe": true, "personalizacao": "completa"}'::jsonb)
on conflict (codigo) do nothing;

create type public.status_assinatura as enum (
  'trialing',
  'active',
  'past_due',
  'cancelled',
  'suspended'
);

create table if not exists public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null unique references public.estabelecimentos(id) on delete cascade,
  plano_codigo text not null references public.planos(codigo),
  status public.status_assinatura not null default 'trialing',
  inicio_em timestamptz not null default now(),
  fim_periodo_em timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.consumo_mensal (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  competencia_ym text not null, -- YYYY-MM
  mensagens_whatsapp_usadas integer not null default 0 check (mensagens_whatsapp_usadas >= 0),
  unique (estabelecimento_id, competencia_ym)
);

alter table public.planos enable row level security;
alter table public.assinaturas enable row level security;
alter table public.consumo_mensal enable row level security;

create policy "planos publicos para leitura autenticada"
  on public.planos for select
  to authenticated
  using (ativo = true);

create policy "membros veem assinatura da empresa"
  on public.assinaturas for select
  using (public.usuario_pertence_estabelecimento(estabelecimento_id));

create policy "membros veem consumo da empresa"
  on public.consumo_mensal for select
  using (public.usuario_pertence_estabelecimento(estabelecimento_id));

-- Enforcement no PostgreSQL: impede exceder limite_profissionais do plano
create or replace function public.verificar_limite_profissionais()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limite integer;
  v_ativos integer;
begin
  if new.ativo is not true then
    return new;
  end if;

  select p.limite_profissionais into v_limite
  from public.assinaturas a
  join public.planos p on p.codigo = a.plano_codigo
  where a.estabelecimento_id = new.estabelecimento_id
    and a.status in ('trialing', 'active');

  if v_limite is null then
    v_limite := 1;
  end if;

  select count(*) into v_ativos
  from public.profissionais
  where estabelecimento_id = new.estabelecimento_id
    and ativo = true
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if v_ativos >= v_limite then
    raise exception 'Limite de % profissionais ativos atingido para o plano atual.', v_limite;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_verificar_limite_profissionais on public.profissionais;
create trigger trg_verificar_limite_profissionais
  before insert or update on public.profissionais
  for each row execute function public.verificar_limite_profissionais();

-- 3. WhatsApp Cloud API (preparo estrutural sem envio automático pago)
create table if not exists public.whatsapp_configuracoes (
  estabelecimento_id uuid primary key references public.estabelecimentos(id) on delete cascade,
  ativo boolean not null default false,
  enviar_confirmacao boolean not null default true,
  enviar_lembrete_24h boolean not null default true,
  enviar_cancelamento boolean not null default true,
  enviar_remarcacao boolean not null default true,
  phone_number_id text,
  updated_at timestamptz not null default now()
);

create table if not exists public.whatsapp_logs (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  agendamento_id uuid references public.agendamentos(id) on delete set null,
  cliente_id uuid references public.clientes(id) on delete set null,
  tipo_evento text not null,
  status text not null, -- pendente | enviado | falha | bloqueado_cota | sem_consentimento | desativado
  erro_detalhe text,
  created_at timestamptz not null default now()
);

alter table public.whatsapp_configuracoes enable row level security;
alter table public.whatsapp_logs enable row level security;

create policy "membros veem e editam config whatsapp"
  on public.whatsapp_configuracoes for all
  using (public.usuario_pertence_estabelecimento(estabelecimento_id))
  with check (public.usuario_pertence_estabelecimento(estabelecimento_id));

create policy "membros veem logs whatsapp"
  on public.whatsapp_logs for select
  using (public.usuario_pertence_estabelecimento(estabelecimento_id));

-- 4. Administração da Plataforma VAZ e Auditoria
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users(id),
  estabelecimento_id uuid references public.estabelecimentos(id) on delete set null,
  acao text not null,
  justificativa text not null,
  detalhes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  acao text not null,
  entidade text not null,
  entidade_id text,
  detalhes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;
alter table public.platform_audit_logs enable row level security;
alter table public.activity_logs enable row level security;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.platform_admins pa
    where pa.user_id = auth.uid()
      and pa.ativo = true
  );
$$;

create policy "somente proprio admin consulta seu registro"
  on public.platform_admins for select
  using (user_id = auth.uid());

create policy "somente platform admins leem audit logs"
  on public.platform_audit_logs for select
  using (public.is_platform_admin());

create policy "membros leem logs da propria empresa"
  on public.activity_logs for select
  using (public.usuario_pertence_estabelecimento(estabelecimento_id));

create or replace function public.admin_alterar_status_empresa(
  p_estabelecimento_id uuid,
  p_suspender boolean,
  p_justificativa text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Acesso negado: privilégio de plataforma VAZ requerido.';
  end if;

  if length(trim(coalesce(p_justificativa, ''))) < 5 then
    raise exception 'Justificativa obrigatória para auditoria.';
  end if;

  update public.estabelecimentos
  set suspenso_em = case when p_suspender then now() else null end,
      motivo_suspensao = case when p_suspender then trim(p_justificativa) else null end,
      updated_at = now()
  where id = p_estabelecimento_id;

  insert into public.platform_audit_logs (
    admin_user_id, estabelecimento_id, acao, justificativa
  ) values (
    auth.uid(),
    p_estabelecimento_id,
    case when p_suspender then 'suspender_empresa' else 'reativar_empresa' end,
    trim(p_justificativa)
  );
end;
$$;

grant execute on function public.admin_alterar_status_empresa(uuid, boolean, text) to authenticated;
