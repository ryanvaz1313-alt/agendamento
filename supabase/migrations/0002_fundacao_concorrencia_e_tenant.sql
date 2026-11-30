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
