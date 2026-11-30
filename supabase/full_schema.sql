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
-- Etapa 2: Fundação Multiempresa, Concorrência Temporal (btree_gist) e RPCs Atômicas

create extension if not exists "btree_gist";

-- 1. Expansão de estabelecimentos para personalização e regras operacionais
alter table public.estabelecimentos
  add column if not exists logo_url text,
  add column if not exists capa_url text,
  add column if not exists cor_primaria text not null default '#2563EB',
  add column if not exists antecedencia_minima_minutos integer not null default 60 check (antecedencia_minima_minutos >= 0 and antecedencia_minima_minutos <= 10080),
  add column if not exists janela_maxima_dias integer not null default 60 check (janela_maxima_dias >= 1 and janela_maxima_dias <= 365),
  add column if not exists politica_cancelamento text not null default 'Cancelamentos e remarcações podem ser feitos com até 2 horas de antecedência.',
  add column if not exists confirmacao_automatica boolean not null default true,
  add column if not exists suspenso_em timestamptz,
  add column if not exists motivo_suspensao text;

-- 2. Horários de funcionamento da empresa (0=Domingo .. 6=Sábado)
create table if not exists public.horarios_estabelecimento (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  hora_abertura time not null,
  hora_fechamento time not null,
  aberto boolean not null default true,
  check (hora_fechamento > hora_abertura),
  unique (estabelecimento_id, dia_semana)
);

-- 3. Foto em profissionais e consentimento LGPD/WhatsApp em clientes
alter table public.profissionais
  add column if not exists foto_url text;

alter table public.clientes
  add column if not exists consentimento_whatsapp boolean not null default false,
  add column if not exists consentimento_whatsapp_em timestamptz;

create unique index if not exists idx_clientes_estab_telefone_unique
  on public.clientes (estabelecimento_id, telefone);

-- 4. Campos de cancelamento, buffer e constraint física contra double-booking
alter table public.agendamentos
  add column if not exists fim_com_buffer timestamptz,
  add column if not exists cancelado_por text,
  add column if not exists cancelado_em timestamptz,
  add column if not exists motivo_cancelamento text;

-- Garante que um mesmo profissional não tenha dois agendamentos ativos sobrepostos
alter table public.agendamentos
  drop constraint if exists agendamentos_sem_sobreposicao_profissional;

alter table public.agendamentos
  add constraint agendamentos_sem_sobreposicao_profissional
  exclude using gist (
    profissional_id with =,
    tstzrange(inicio, coalesce(fim_com_buffer, fim), '[)') with &&
  )
  where (status in ('pendente', 'confirmado', 'em_atendimento'));

-- 5. RLS completo para as tabelas operacionais faltantes
alter table public.horarios_estabelecimento enable row level security;

create policy "membros atualizam estabelecimento"
  on public.estabelecimentos for update
  using (
    exists (
      select 1 from public.membros_estabelecimento m
      where m.estabelecimento_id = id
        and m.user_id = auth.uid()
        and m.ativo = true
        and m.papel in ('proprietario', 'gerente')
    )
  )
  with check (
    exists (
      select 1 from public.membros_estabelecimento m
      where m.estabelecimento_id = id
        and m.user_id = auth.uid()
        and m.ativo = true
        and m.papel in ('proprietario', 'gerente')
    )
  );

create policy "membros gerenciam horarios estabelecimento"
  on public.horarios_estabelecimento for all
  using (public.usuario_pertence_estabelecimento(estabelecimento_id))
  with check (public.usuario_pertence_estabelecimento(estabelecimento_id));

create policy "membros gerenciam profissional_servicos"
  on public.profissional_servicos for all
  using (
    exists (
      select 1 from public.profissionais p
      where p.id = profissional_id
        and public.usuario_pertence_estabelecimento(p.estabelecimento_id)
    )
  )
  with check (
    exists (
      select 1 from public.profissionais p
      where p.id = profissional_id
        and public.usuario_pertence_estabelecimento(p.estabelecimento_id)
    )
  );

create policy "membros gerenciam disponibilidades"
  on public.disponibilidades for all
  using (
    exists (
      select 1 from public.profissionais p
      where p.id = profissional_id
        and public.usuario_pertence_estabelecimento(p.estabelecimento_id)
    )
  )
  with check (
    exists (
      select 1 from public.profissionais p
      where p.id = profissional_id
        and public.usuario_pertence_estabelecimento(p.estabelecimento_id)
    )
  );

create policy "membros gerenciam bloqueios"
  on public.bloqueios_agenda for all
  using (
    exists (
      select 1 from public.profissionais p
      where p.id = profissional_id
        and public.usuario_pertence_estabelecimento(p.estabelecimento_id)
    )
  )
  with check (
    exists (
      select 1 from public.profissionais p
      where p.id = profissional_id
        and public.usuario_pertence_estabelecimento(p.estabelecimento_id)
    )
  );

-- 6. RPC de Onboarding (cria empresa, horários padrão e vínculo de proprietário)
create or replace function public.criar_empresa_onboarding(
  p_nome text,
  p_slug text,
  p_telefone text default null,
  p_endereco text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_estab_id uuid;
  v_dia smallint;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Usuário não autenticado.';
  end if;

  insert into public.estabelecimentos (nome, slug, telefone, endereco)
  values (trim(p_nome), lower(trim(p_slug)), p_telefone, p_endereco)
  returning id into v_estab_id;

  insert into public.membros_estabelecimento (estabelecimento_id, user_id, papel, ativo)
  values (v_estab_id, v_user_id, 'proprietario', true);

  -- Seg a Sex 09:00-19:00, Sáb 09:00-16:00
  for v_dia in 1..6 loop
    insert into public.horarios_estabelecimento (
      estabelecimento_id, dia_semana, hora_abertura, hora_fechamento, aberto
    ) values (
      v_estab_id,
      v_dia,
      '09:00'::time,
      case when v_dia = 6 then '16:00'::time else '19:00'::time end,
      true
    );
  end loop;

  insert into public.horarios_estabelecimento (
    estabelecimento_id, dia_semana, hora_abertura, hora_fechamento, aberto
  ) values (
    v_estab_id, 0, '09:00'::time, '13:00'::time, false
  );

  return v_estab_id;
end;
$$;

-- 7. RPC Pública Atômica para Reserva de Horário (com lock e validação total no servidor)
create or replace function public.reservar_agendamento_publico(
  p_slug text,
  p_servico_id uuid,
  p_profissional_id uuid,
  p_inicio timestamptz,
  p_cliente_nome text,
  p_cliente_telefone text,
  p_observacoes text default null,
  p_consentimento_whatsapp boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estab public.estabelecimentos%rowtype;
  v_servico public.servicos%rowtype;
  v_prof public.profissionais%rowtype;
  v_cliente_id uuid;
  v_fim timestamptz;
  v_fim_buffer timestamptz;
  v_status public.status_agendamento;
  v_agendamento_id uuid;
  v_local_inicio timestamp;
  v_dia_semana smallint;
  v_hora_inicio time;
  v_hora_fim time;
  v_emp_horario public.horarios_estabelecimento%rowtype;
  v_prof_disp public.disponibilidades%rowtype;
  v_conflito_bloqueio boolean;
begin
  if p_consentimento_whatsapp is not true then
    raise exception 'É obrigatório aceitar a política de comunicação para concluir o agendamento.';
  end if;

  select * into v_estab
  from public.estabelecimentos
  where slug = lower(trim(p_slug))
    and ativo = true
    and suspenso_em is null;

  if not found then
    raise exception 'Estabelecimento indisponível ou não encontrado.';
  end if;

  select * into v_servico
  from public.servicos
  where id = p_servico_id
    and estabelecimento_id = v_estab.id
    and ativo = true;

  if not found then
    raise exception 'Serviço inválido ou inativo.';
  end if;

  select * into v_prof
  from public.profissionais
  where id = p_profissional_id
    and estabelecimento_id = v_estab.id
    and ativo = true;

  if not found then
    raise exception 'Profissional inválido ou inativo.';
  end if;

  if not exists (
    select 1 from public.profissional_servicos
    where profissional_id = v_prof.id and servico_id = v_servico.id
  ) then
    raise exception 'Profissional não habilitado para o serviço selecionado.';
  end if;

  -- Lock transacional para serializar reservas concorrentes no mesmo profissional/dia
  perform pg_advisory_xact_lock(hashtext(v_prof.id::text || to_char(p_inicio at time zone v_estab.fuso_horario, 'YYYY-MM-DD')));

  -- Antecedência mínima e janela máxima
  if p_inicio < now() + make_interval(mins => v_estab.antecedencia_minima_minutos) then
    raise exception 'Horário fora da antecedência mínima exigida (% minutos).', v_estab.antecedencia_minima_minutos;
  end if;

  if p_inicio > now() + make_interval(days => v_estab.janela_maxima_dias) then
    raise exception 'Data além da janela máxima de agendamento (% dias).', v_estab.janela_maxima_dias;
  end if;

  v_fim := p_inicio + make_interval(mins => v_servico.duracao_minutos);
  v_fim_buffer := v_fim + make_interval(mins => v_servico.buffer_minutos);

  v_local_inicio := p_inicio at time zone v_estab.fuso_horario;
  v_dia_semana := extract(dow from v_local_inicio)::smallint;
  v_hora_inicio := v_local_inicio::time;
  v_hora_fim := ((v_fim at time zone v_estab.fuso_horario)::time);

  -- Valida expediente da empresa
  select * into v_emp_horario
  from public.horarios_estabelecimento
  where estabelecimento_id = v_estab.id
    and dia_semana = v_dia_semana
    and aberto = true;

  if not found or v_hora_inicio < v_emp_horario.hora_abertura or v_hora_fim > v_emp_horario.hora_fechamento then
    raise exception 'Horário fora do funcionamento da empresa.';
  end if;

  -- Valida expediente individual do profissional
  select * into v_prof_disp
  from public.disponibilidades
  where profissional_id = v_prof.id
    and dia_semana = v_dia_semana
    and ativo = true;

  if not found or v_hora_inicio < v_prof_disp.hora_inicio or v_hora_fim > v_prof_disp.hora_fim then
    raise exception 'Horário fora do expediente do profissional.';
  end if;

  if v_prof_disp.intervalo_inicio is not null and v_prof_disp.intervalo_fim is not null then
    if v_hora_inicio < v_prof_disp.intervalo_fim and v_hora_fim > v_prof_disp.intervalo_inicio then
      raise exception 'Horário coincide com o intervalo do profissional.';
    end if;
  end if;

  -- Valida bloqueios de agenda
  select exists (
    select 1 from public.bloqueios_agenda b
    where b.profissional_id = v_prof.id
      and b.inicio < v_fim_buffer
      and b.fim > p_inicio
  ) into v_conflito_bloqueio;

  if v_conflito_bloqueio then
    raise exception 'Horário bloqueado na agenda do profissional.';
  end if;

  -- Upsert de cliente por telefone dentro da empresa
  insert into public.clientes (
    estabelecimento_id, nome, telefone, consentimento_whatsapp, consentimento_whatsapp_em
  ) values (
    v_estab.id,
    trim(p_cliente_nome),
    regexp_replace(p_cliente_telefone, '\D', '', 'g'),
    p_consentimento_whatsapp,
    case when p_consentimento_whatsapp then now() else null end
  )
  on conflict (estabelecimento_id, telefone) do update
    set nome = excluded.nome,
        consentimento_whatsapp = excluded.consentimento_whatsapp,
        consentimento_whatsapp_em = coalesce(public.clientes.consentimento_whatsapp_em, excluded.consentimento_whatsapp_em)
  returning id into v_cliente_id;

  v_status := case when v_estab.confirmacao_automatica then 'confirmado' else 'pendente' end;

  insert into public.agendamentos (
    estabelecimento_id, profissional_id, servico_id, cliente_id,
    inicio, fim, fim_com_buffer, status, valor_centavos, observacoes, origem
  ) values (
    v_estab.id, v_prof.id, v_servico.id, v_cliente_id,
    p_inicio, v_fim, v_fim_buffer, v_status, v_servico.preco_centavos, nullif(trim(p_observacoes), ''), 'online'
  )
  returning id into v_agendamento_id;

  return jsonb_build_object(
    'agendamento_id', v_agendamento_id,
    'status', v_status,
    'inicio', p_inicio,
    'fim', v_fim,
    'valor_centavos', v_servico.preco_centavos
  );
exception
  when exclusion_violation then
    raise exception 'Este horário acabou de ser reservado por outro cliente. Escolha outro horário.';
end;
$$;

grant execute on function public.criar_empresa_onboarding(text, text, text, text) to authenticated;
grant execute on function public.reservar_agendamento_publico(text, uuid, uuid, timestamptz, text, text, text, boolean) to anon, authenticated;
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
