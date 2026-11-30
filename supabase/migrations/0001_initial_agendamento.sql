-- Schema inicial para Sistema de Agendamento de Serviços com Hora Marcada
-- Padrão: pt-BR, fuso horário America/Sao_Paulo, valores em centavos (BRL)

create extension if not exists "pgcrypto";

create type public.status_agendamento as enum (
  'pendente',
  'confirmado',
  'em_atendimento',
  'concluido',
  'cancelado',
  'nao_compareceu'
);

create type public.papel_membro as enum (
  'proprietario',
  'gerente',
  'profissional',
  'recepcao'
);

create table public.estabelecimentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,
  fuso_horario text not null default 'America/Sao_Paulo',
  telefone text,
  endereco text,
  intervalo_grade_minutos integer not null default 30 check (intervalo_grade_minutos in (15, 20, 30, 60)),
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.membros_estabelecimento (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  papel public.papel_membro not null default 'profissional',
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (estabelecimento_id, user_id)
);

create table public.profissionais (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  nome text not null,
  especialidade text,
  email text,
  telefone text,
  cor_agenda text not null default '#0f766e',
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.servicos (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  nome text not null,
  descricao text,
  duracao_minutos integer not null check (duracao_minutos > 0 and duracao_minutos <= 480),
  buffer_minutos integer not null default 0 check (buffer_minutos >= 0 and buffer_minutos <= 120),
  preco_centavos integer not null default 0 check (preco_centavos >= 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profissional_servicos (
  profissional_id uuid not null references public.profissionais(id) on delete cascade,
  servico_id uuid not null references public.servicos(id) on delete cascade,
  primary key (profissional_id, servico_id)
);

create table public.disponibilidades (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null references public.profissionais(id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6), -- 0=Domingo .. 6=Sábado
  hora_inicio time not null,
  hora_fim time not null,
  intervalo_inicio time,
  intervalo_fim time,
  ativo boolean not null default true,
  check (hora_fim > hora_inicio),
  check (
    (intervalo_inicio is null and intervalo_fim is null)
    or (intervalo_inicio is not null and intervalo_fim is not null and intervalo_fim > intervalo_inicio)
  ),
  unique (profissional_id, dia_semana)
);

create table public.bloqueios_agenda (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null references public.profissionais(id) on delete cascade,
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text,
  created_at timestamptz not null default now(),
  check (fim > inicio)
);

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  nome text not null,
  telefone text not null,
  email text,
  observacoes text,
  created_at timestamptz not null default now()
);

create table public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  profissional_id uuid not null references public.profissionais(id) on delete restrict,
  servico_id uuid not null references public.servicos(id) on delete restrict,
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  inicio timestamptz not null,
  fim timestamptz not null,
  status public.status_agendamento not null default 'pendente',
  valor_centavos integer not null default 0 check (valor_centavos >= 0),
  observacoes text,
  origem text not null default 'online',
  created_at timestamptz not null default now(),
  check (fim > inicio)
);

create index idx_agendamentos_estabelecimento_inicio
  on public.agendamentos (estabelecimento_id, inicio);

create index idx_agendamentos_profissional_inicio
  on public.agendamentos (profissional_id, inicio);

create index idx_clientes_estabelecimento_telefone
  on public.clientes (estabelecimento_id, telefone);

-- Função auxiliar para RLS multiempresa
create or replace function public.usuario_pertence_estabelecimento(estab_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.membros_estabelecimento m
    where m.estabelecimento_id = estab_id
      and m.user_id = auth.uid()
      and m.ativo = true
  );
$$;

alter table public.estabelecimentos enable row level security;
alter table public.membros_estabelecimento enable row level security;
alter table public.profissionais enable row level security;
alter table public.servicos enable row level security;
alter table public.profissional_servicos enable row level security;
alter table public.disponibilidades enable row level security;
alter table public.bloqueios_agenda enable row level security;
alter table public.clientes enable row level security;
alter table public.agendamentos enable row level security;

-- Políticas iniciais para membros autenticados do estabelecimento
create policy "membros veem estabelecimento"
  on public.estabelecimentos for select
  using (public.usuario_pertence_estabelecimento(id));

create policy "membros veem proprios vinculos"
  on public.membros_estabelecimento for select
  using (user_id = auth.uid());

create policy "membros gerenciam profissionais"
  on public.profissionais for all
  using (public.usuario_pertence_estabelecimento(estabelecimento_id))
  with check (public.usuario_pertence_estabelecimento(estabelecimento_id));

create policy "membros gerenciam servicos"
  on public.servicos for all
  using (public.usuario_pertence_estabelecimento(estabelecimento_id))
  with check (public.usuario_pertence_estabelecimento(estabelecimento_id));

create policy "membros gerenciam clientes"
  on public.clientes for all
  using (public.usuario_pertence_estabelecimento(estabelecimento_id))
  with check (public.usuario_pertence_estabelecimento(estabelecimento_id));

create policy "membros gerenciam agendamentos"
  on public.agendamentos for all
  using (public.usuario_pertence_estabelecimento(estabelecimento_id))
  with check (public.usuario_pertence_estabelecimento(estabelecimento_id));
