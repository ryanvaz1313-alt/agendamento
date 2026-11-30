import type {
  ConfiguracaoWhatsapp,
  LogWhatsapp,
} from "../agendamento/types.ts";
import { PLANS_CATALOG, type PlanoCodigo } from "../assinaturas/plans.ts";

export type WhatsappEventType = LogWhatsapp["tipoEvento"];

export interface PrepareWhatsappParams {
  agendamentoId: string;
  clienteNome: string;
  clienteTelefone: string;
  consentimentoWhatsapp: boolean;
  tipoEvento: WhatsappEventType;
  config: ConfiguracaoWhatsapp;
  plano: PlanoCodigo;
  estabelecimentoNome: string;
  dataHoraFormatada: string;
  servicoNome: string;
}

/**
 * Prepara e valida o disparo de notificação para a WhatsApp Cloud API da Meta.
 * Não realiza chamadas pagas nem ativa integrações externas sem autorização explícita.
 */
export function prepareWhatsappNotification(
  params: PrepareWhatsappParams
): LogWhatsapp {
  const nowIso = new Date().toISOString();
  const baseLog = {
    id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agendamentoId: params.agendamentoId,
    destinatarioNome: params.clienteNome,
    destinatarioTelefone: params.clienteTelefone,
    tipoEvento: params.tipoEvento,
    createdAt: nowIso,
  };

  if (!params.consentimentoWhatsapp) {
    return {
      ...baseLog,
      status: "sem_consentimento",
      detalhe: "Cliente não autorizou notificações via WhatsApp.",
    };
  }

  const eventEnabled =
    (params.tipoEvento === "confirmacao" && params.config.enviarConfirmacao) ||
    (params.tipoEvento === "lembrete_24h" && params.config.enviarLembrete24h) ||
    (params.tipoEvento === "cancelamento" && params.config.enviarCancelamento) ||
    (params.tipoEvento === "remarcacao" && params.config.enviarRemarcacao);

  if (!params.config.ativo || !eventEnabled) {
    return {
      ...baseLog,
      status: "desativado",
      detalhe:
        "Integração WhatsApp Cloud API aguardando ativação/autorização comercial.",
    };
  }

  const limit = PLANS_CATALOG[params.plano].limiteMensagensMes;
  if (params.config.mensagensUsadasMes >= limit) {
    return {
      ...baseLog,
      status: "bloqueado_cota",
      detalhe: `Cota mensal de ${limit} mensagens do plano atingida.`,
    };
  }

  return {
    ...baseLog,
    status: "pendente",
    detalhe: `Payload preparado (${params.servicoNome} em ${params.dataHoraFormatada} - ${params.estabelecimentoNome}).`,
  };
}
