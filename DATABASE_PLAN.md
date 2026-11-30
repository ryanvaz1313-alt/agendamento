# Plano de Banco de Dados — VAZ Agendamento

Banco alvo: **PostgreSQL gerenciado pelo Supabase**, com **Row Level Security (RLS)** habilitado em todas as tabelas e operações críticas encapsuladas em funções transacionais (`RPC`).

---

## 1. Entidades Principais

### Núcleo Multiempresa e Acesso
- **`estabelecimentos`**:
  - `id`, `nome`, `slug` (único, indexado para página pública), `fuso_horario` (`America/Sao_Paulo`), `telefone`, `endereco`, `ativo`, `suspenso_em`, `motivo_suspensao`.
  - Personalização pública: `logo_url`, `capa_url`, `cor_primaria` (padrão `#2563EB`).
  - Regras operacionais: `intervalo_grade_minutos`, `antecedencia_minima_minutos`, `janela_maxima_dias`, `politica_cancelamento`, `confirmacao_automatica` (boolean).
- **`horarios_estabelecimento`**:
  - `estabelecimento_id`, `dia_semana` (`0..6`), `hora_abertura`, `hora_fechamento`, `aberto`.
- **`membros_estabelecimento`**:
  - `estabelecimento_id`, `user_id` (`auth.users`), `papel` (`proprietario`, `gerente`, `profissional`, `recepcao`), `ativo`.

### Operação de Agendamento
- **`profissionais`**:
  - `id`, `estabelecimento_id`, `user_id` (opcional), `nome`, `foto_url`, `especialidade`, `cor_agenda`, `ativo`.
- **`servicos`**:
  - `id`, `estabelecimento_id`, `nome`, `descricao`, `duracao_minutos`, `buffer_minutos`, `preco_centavos`, `ativo`.
- **`profissional_servicos`**:
  - Vínculo N:N entre `profissionais` e `servicos`.
- **`disponibilidades`**:
  - Horário semanal individual de cada profissional (`dia_semana`, `hora_inicio`, `hora_fim`, `intervalo_inicio`, `intervalo_fim`, `ativo`).
- **`bloqueios_agenda`**:
  - Bloqueios pontuais por profissional (`inicio`, `fim`, `motivo`).
- **`clientes`**:
  - `id`, `estabelecimento_id`, `nome`, `telefone`, `email`, `observacoes`, `consentimento_whatsapp`, `consentimento_whatsapp_em`.
- **`agendamentos`**:
  - `id`, `estabelecimento_id`, `profissional_id`, `servico_id`, `cliente_id`, `inicio`, `fim`, `periodo_ocupado` (`tstzrange` cobrindo `inicio` até `fim + buffer`), `status` (`pendente`, `confirmado`, `em_atendimento`, `concluido`, `cancelado`, `nao_compareceu`), `valor_centavos`, `observacoes`, `origem` (`online`, `recepcao`), `cancelado_por`, `cancelado_em`, `motivo_cancelamento`.

### Financeiro
- **`lancamentos_financeiros`**:
  - `id`, `estabelecimento_id`, `agendamento_id` (opcional), `tipo` (`receita`), `status` (`pendente`, `pago`, `cancelado`, `estornado`), `valor_centavos`, `forma_pagamento`, `vencimento_em`, `pago_em`, `observacoes`.

### Planos, Assinaturas e Consumo
- **`planos`**:
  - `codigo` (`essencial`, `profissional`, `equipe`), `nome`, `limite_profissionais` (`1`, `3`, `10`), `limite_mensagens_mes`, `recursos` (`jsonb`), `ativo`.
- **`assinaturas`**:
  - `id`, `estabelecimento_id`, `plano_codigo`, `status` (`trialing`, `active`, `past_due`, `cancelled`, `suspended`), `inicio_em`, `fim_periodo_em`.
- **`consumo_mensal`**:
  - Contadores por `(estabelecimento_id, competencia_ym)` para mensagens WhatsApp e métricas de uso.

### WhatsApp Cloud API (Preparação)
- **`whatsapp_configuracoes`**:
  - `estabelecimento_id`, `ativo`, `enviar_confirmacao`, `enviar_lembrete_24h`, `enviar_cancelamento`, `enviar_remarcacao`, `phone_number_id` (referência sem expor segredos no frontend).
- **`whatsapp_logs`**:
  - `id`, `estabelecimento_id`, `agendamento_id`, `cliente_id`, `tipo_evento`, `status` (`pendente`, `enviado`, `falha`, `bloqueado_cota`, `sem_consentimento`), `erro_detalhe`, `created_at`.

### Administração da Plataforma VAZ e Auditoria
- **`platform_admins`**:
  - `user_id` (`auth.users`), `nome`, `ativo`, `created_at`.
- **`audit_logs`**:
  - Trilha imutável de ações críticas (criação/cancelamento/remarcação de agendamento, alterações de configurações, suspensão/reativação de empresa, alteração de plano).

---

## 2. Prevenção de Concorrência (Overbooking Zero)

A validação no banco atua em duas camadas complementares:

1. **Constraint física de exclusão no PostgreSQL (`btree_gist`)**:
   ```sql
   create extension if not exists btree_gist;

   alter table public.agendamentos
     add constraint agendamentos_sem_sobreposicao_profissional
     exclude using gist (
       profissional_id with =,
       tstzrange(inicio, fim_com_buffer, '[)') with &&
     )
     where (status in ('pendente', 'confirmado', 'em_atendimento'));
   ```
   Mesmo sob duas requisições simultâneas no mesmo milissegundo, o PostgreSQL garante atomicamente que apenas uma transação confirma o horário; a segunda recebe erro de conflito (`23P01`) tratado de forma amigável na interface.

2. **RPC Atômica (`reservar_agendamento_publico` / `criar_agendamento_interno`)**:
   - Executa `pg_advisory_xact_lock` no `profissional_id` + data.
   - Valida: empresa ativa e não suspensa, serviço ativo e vinculado ao profissional, horário dentro do funcionamento da empresa e do profissional, ausência de intervalo/bloqueio, respeito à antecedência mínima e janela máxima, e aplica status inicial (`confirmado` ou `pendente`) conforme `confirmacao_automatica`.
   - Cria ou atualiza `clientes` pelo telefone normalizado dentro do mesmo `estabelecimento_id` e registra consentimento WhatsApp quando marcado.

---

## 3. Estratégia de RLS e Grants

- Todas as tabelas têm `ENABLE ROW LEVEL SECURITY`.
- Acesso `anon` não tem `SELECT` direto em `clientes`, `agendamentos`, `lancamentos_financeiros` ou `audit_logs`.
- A página pública lê apenas dados públicos sanitizados do estabelecimento, serviços ativos, profissionais ativos (sem e-mail/telefone pessoal) e horários disponíveis calculados via RPC segura `listar_horarios_disponiveis`.
- Criação de profissionais e envio de mensagens validam o limite do plano diretamente no banco antes de efetivar o insert.
