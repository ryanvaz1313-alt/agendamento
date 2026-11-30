import type { PlanoCodigo, StatusAssinatura } from "@/modules/assinaturas/plans";

export type StatusAgendamento =
  | "pendente"
  | "confirmado"
  | "em_atendimento"
  | "concluido"
  | "cancelado"
  | "nao_compareceu";

export type StatusFinanceiro = "pendente" | "pago" | "cancelado" | "estornado";

export interface Estabelecimento {
  id: string;
  nome: string;
  slug: string;
  telefone: string;
  endereco: string;
  fusoHorario: string;
  intervaloGradeMinutos: 15 | 20 | 30 | 60;
  logoUrl?: string;
  capaUrl?: string;
  corPrimaria: string;
  antecedenciaMinimaMinutos: number;
  janelaMaximaDias: number;
  politicaCancelamento: string;
  confirmacaoAutomatica: boolean;
  planoCodigo: PlanoCodigo;
  assinaturaStatus: StatusAssinatura;
  suspenso: boolean;
}

export interface HorarioEstabelecimento {
  diaSemana: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  horaAbertura: string; // HH:mm
  horaFechamento: string; // HH:mm
  aberto: boolean;
}

export interface Profissional {
  id: string;
  estabelecimentoId: string;
  nome: string;
  fotoUrl?: string;
  especialidade: string;
  corAgenda: string;
  ativo: boolean;
  servicoIds: string[];
}

export interface Servico {
  id: string;
  estabelecimentoId: string;
  nome: string;
  descricao: string;
  duracaoMinutos: number;
  bufferMinutos: number;
  precoCentavos: number;
  ativo: boolean;
}

export interface DisponibilidadeSemanal {
  id: string;
  profissionalId: string;
  diaSemana: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  horaInicio: string; // HH:mm
  horaFim: string; // HH:mm
  intervaloInicio?: string; // HH:mm
  intervaloFim?: string; // HH:mm
  ativo: boolean;
}

export interface BloqueioAgenda {
  id: string;
  profissionalId: string;
  inicio: string; // ISO 8601
  fim: string; // ISO 8601
  motivo?: string;
}

export interface Cliente {
  id: string;
  estabelecimentoId: string;
  nome: string;
  telefone: string;
  email?: string;
  observacoes?: string;
  consentimentoWhatsapp: boolean;
  consentimentoWhatsappEm?: string;
  createdAt: string;
}

export interface Agendamento {
  id: string;
  estabelecimentoId: string;
  profissionalId: string;
  servicoId: string;
  clienteId?: string;
  clienteNome: string;
  clienteTelefone: string;
  clienteEmail?: string;
  inicio: string; // ISO 8601
  fim: string; // ISO 8601
  status: StatusAgendamento;
  valorCentavos: number;
  observacoes?: string;
  origem: "online" | "recepcao";
  canceladoEm?: string;
  motivoCancelamento?: string;
}

export interface LancamentoFinanceiro {
  id: string;
  estabelecimentoId: string;
  agendamentoId?: string;
  descricao: string;
  valorCentavos: number;
  status: StatusFinanceiro;
  formaPagamento?: "pix" | "cartao_credito" | "cartao_debito" | "dinheiro";
  vencimentoEm: string; // YYYY-MM-DD
  pagoEm?: string;
  observacoes?: string;
}

export interface ConfiguracaoWhatsapp {
  ativo: boolean;
  enviarConfirmacao: boolean;
  enviarLembrete24h: boolean;
  enviarCancelamento: boolean;
  enviarRemarcacao: boolean;
  mensagensUsadasMes: number;
}

export interface LogWhatsapp {
  id: string;
  agendamentoId?: string;
  destinatarioNome: string;
  destinatarioTelefone: string;
  tipoEvento: "confirmacao" | "lembrete_24h" | "cancelamento" | "remarcacao";
  status:
    | "pendente"
    | "enviado"
    | "falha"
    | "bloqueado_cota"
    | "sem_consentimento"
    | "desativado";
  detalhe: string;
  createdAt: string;
}

export interface SlotDisponivel {
  hora: string; // HH:mm
  inicioIso: string;
  fimIso: string;
  profissionalId?: string;
}

export const STATUS_LABELS: Record<StatusAgendamento, string> = {
  pendente: "Pendente",
  confirmado: "Confirmado",
  em_atendimento: "Em atendimento",
  concluido: "Concluído",
  cancelado: "Cancelado",
  nao_compareceu: "Não compareceu",
};

export const STATUS_FINANCEIRO_LABELS: Record<StatusFinanceiro, string> = {
  pendente: "Pendente",
  pago: "Recebido",
  cancelado: "Cancelado",
  estornado: "Estornado",
};

export const DIAS_SEMANA_LABELS: Record<number, string> = {
  0: "Domingo",
  1: "Segunda-feira",
  2: "Terça-feira",
  3: "Quarta-feira",
  4: "Quinta-feira",
  5: "Sexta-feira",
  6: "Sábado",
};

export const DIAS_SEMANA_CURTO: Record<number, string> = {
  0: "Dom",
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
};
