# Segurança e Privacidade — VAZ Agendamento

## 1. Princípios Obrigatórios

- **Nunca confiar no cliente:** Toda regra de negócio, permissão, vínculo de empresa, disponibilidade de horário e cota de plano é validada no servidor e reforçada no PostgreSQL.
- **Segredos protegidos:** `SUPABASE_SERVICE_ROLE_KEY`, tokens da Meta WhatsApp Cloud API e futuras chaves de pagamento jamais são expostos em componentes client, bundle público ou repositório Git.
- **Isolamento estrito entre empresas:** Cada registro pertence a um `estabelecimento_id`. Consultas autenticadas filtram pelo tenant resolvido no servidor e passam por RLS no banco.

## 2. Controles por Camada

### Autenticação e Sessão
- Autenticação via Supabase Auth com sessão verificada no servidor (`createSupabaseServerClient`) e renovação via `src/proxy.ts`.
- Rotas do painel (`(dashboard)/*`) exigem usuário autenticado + vínculo ativo em `membros_estabelecimento`.

### Autorização e RBAC
- Papéis por empresa:
  - `proprietario`: acesso completo, configurações, equipe, financeiro, planos.
  - `gerente`: operação completa de agenda, clientes, serviços, profissionais e relatórios.
  - `profissional`: visualização e gestão da própria agenda/bloqueios (conforme permissão).
  - `recepcao`: agenda, clientes e recebimentos sem alterar configurações críticas da empresa.
- Área administrativa VAZ (`/admin`): separada, verificada contra `platform_admins` no servidor em modo **fail-closed** (qualquer erro ou ausência de configuração nega acesso).

### Proteção da Página Pública (`/agendar/[slug]`)
- Não expõe lista de clientes existentes, observações internas ou valores financeiros de outros clientes.
- A consulta de disponibilidade retorna apenas janelas de horários (`HH:mm`), nunca os detalhes dos agendamentos que ocupam a grade.
- Submissão pública passa por validação estrita de esquema (`zod`), normalização de telefone e RPC atômica com proteção contra concorrência.

### Privacidade e LGPD (WhatsApp)
- Armazenamento explícito de consentimento (`consentimento_whatsapp` e timestamp) aceito pelo cliente antes do agendamento.
- Logs de auditoria e mensagens não armazenam segredos de API.

## 3. Checklist Obrigatório antes de Produção

1. Aplicar todas as migrations em projeto Supabase dedicado de staging.
2. Testar isolamento cruzado com dois usuários de empresas distintas (leitura e escrita diretas via API/RLS).
3. Testar concorrência real (duas chamadas simultâneas no mesmo horário e profissional).
4. Auditar permissões da role `anon` e `authenticated` em todas as tabelas e RPCs.
5. Configurar variáveis de ambiente seguras no provedor de hospedagem e políticas de backup.
