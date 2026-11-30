export type StatusAgendamento =
  | "pendente"
  | "confirmado"
  | "em_atendimento"
  | "concluido"
  | "cancelado"
  | "nao_compareceu";

export interface Estabelecimento {
  id: string;
  nome: string;
  slug: string;
  telefone: string;
  endereco: string;
  fusoHorario: string;
  intervaloGradeMinutos: 15 | 20 | 30 | 60;
}

export interface Profissional {
  id: string;
  estabelecimentoId: string;
  nome: string;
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
  /** 0 = Domingo, 1 = Segunda, ..., 6 = Sábado */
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

export interface Agendamento {
  id: string;
  estabelecimentoId: string;
  profissionalId: string;
  servicoId: string;
  clienteNome: string;
  clienteTelefone: string;
  clienteEmail?: string;
  inicio: string; // ISO 8601
  fim: string; // ISO 8601
  status: StatusAgendamento;
  valorCentavos: number;
  observacoes?: string;
  origem: "online" | "recepcao";
}

export interface SlotDisponivel {
  hora: string; // HH:mm
  inicioIso: string;
  fimIso: string;
}

export const STATUS_LABELS: Record<StatusAgendamento, string> = {
  pendente: "Pendente",
  confirmado: "Confirmado",
  em_atendimento: "Em atendimento",
  concluido: "Concluído",
  cancelado: "Cancelado",
  nao_compareceu: "Não compareceu",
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
