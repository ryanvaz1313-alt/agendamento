import { addDaysToDateString, buildSaoPauloIso, getDateStringFromIso } from "./slots";
import type {
  Agendamento,
  BloqueioAgenda,
  Cliente,
  ConfiguracaoWhatsapp,
  DisponibilidadeSemanal,
  Estabelecimento,
  HorarioEstabelecimento,
  LancamentoFinanceiro,
  LogWhatsapp,
  Profissional,
  Servico,
} from "./types";

export const DEMO_TODAY = getDateStringFromIso(new Date().toISOString());

export const DEMO_ESTABELECIMENTO: Estabelecimento = {
  id: "est-studio-vaz",
  nome: "Studio VAZ — Beleza & Barbearia",
  slug: "studio-vaz",
  telefone: "(11) 99842-1100",
  endereco: "Rua Augusta, 1420 — Consolação, São Paulo/SP",
  fusoHorario: "America/Sao_Paulo",
  intervaloGradeMinutos: 30,
  corPrimaria: "#2563EB",
  antecedenciaMinimaMinutos: 30,
  janelaMaximaDias: 60,
  politicaCancelamento:
    "Cancelamentos e remarcações podem ser solicitados com até 2 horas de antecedência.",
  confirmacaoAutomatica: true,
  planoCodigo: "profissional",
  assinaturaStatus: "active",
  suspenso: false,
};

export const DEMO_HORARIOS_ESTABELECIMENTO: HorarioEstabelecimento[] = [
  { diaSemana: 0, horaAbertura: "09:00", horaFechamento: "13:00", aberto: false },
  { diaSemana: 1, horaAbertura: "09:00", horaFechamento: "19:00", aberto: true },
  { diaSemana: 2, horaAbertura: "09:00", horaFechamento: "19:00", aberto: true },
  { diaSemana: 3, horaAbertura: "09:00", horaFechamento: "19:00", aberto: true },
  { diaSemana: 4, horaAbertura: "09:00", horaFechamento: "19:00", aberto: true },
  { diaSemana: 5, horaAbertura: "09:00", horaFechamento: "19:00", aberto: true },
  { diaSemana: 6, horaAbertura: "09:00", horaFechamento: "16:00", aberto: true },
];

export const DEMO_SERVICOS: Servico[] = [
  {
    id: "serv-corte",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Corte Masculino",
    descricao: "Corte personalizado com lavagem e finalização.",
    duracaoMinutos: 30,
    bufferMinutos: 0,
    precoCentavos: 6000,
    ativo: true,
  },
  {
    id: "serv-barba",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Barba Terapia",
    descricao: "Toalha quente, navalha e hidratação pós-barba.",
    duracaoMinutos: 30,
    bufferMinutos: 0,
    precoCentavos: 5000,
    ativo: true,
  },
  {
    id: "serv-combo",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Combo Corte + Barba",
    descricao: "Pacote completo com acabamento e lavagem.",
    duracaoMinutos: 60,
    bufferMinutos: 0,
    precoCentavos: 9900,
    ativo: true,
  },
  {
    id: "serv-sobrancelha",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Design de Sobrancelhas",
    descricao: "Mapeamento facial, alinhamento e limpeza.",
    duracaoMinutos: 30,
    bufferMinutos: 0,
    precoCentavos: 4500,
    ativo: true,
  },
  {
    id: "serv-hidratacao",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Hidratação Capilar Profunda",
    descricao: "Tratamento nutritivo com escova modeladora.",
    duracaoMinutos: 60,
    bufferMinutos: 15,
    precoCentavos: 12000,
    ativo: true,
  },
];

export const DEMO_PROFISSIONAIS: Profissional[] = [
  {
    id: "prof-lucas",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Lucas Almeida",
    especialidade: "Barbeiro Sênior",
    corAgenda: "#2563EB",
    ativo: true,
    servicoIds: ["serv-corte", "serv-barba", "serv-combo"],
  },
  {
    id: "prof-camila",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Camila Ferreira",
    especialidade: "Visagista & Estética",
    corAgenda: "#09090B",
    ativo: true,
    servicoIds: ["serv-corte", "serv-sobrancelha", "serv-hidratacao"],
  },
  {
    id: "prof-rafael",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Rafael Costa",
    especialidade: "Barbeiro & Estilo",
    corAgenda: "#1D4ED8",
    ativo: true,
    servicoIds: ["serv-corte", "serv-barba", "serv-combo"],
  },
];

const WEEKDAYS_WORK: Array<0 | 1 | 2 | 3 | 4 | 5 | 6> = [1, 2, 3, 4, 5, 6];

export const DEMO_DISPONIBILIDADES: DisponibilidadeSemanal[] =
  DEMO_PROFISSIONAIS.flatMap((prof) =>
    WEEKDAYS_WORK.map((diaSemana) => ({
      id: `disp-${prof.id}-${diaSemana}`,
      profissionalId: prof.id,
      diaSemana,
      horaInicio: "09:00",
      horaFim: diaSemana === 6 ? "16:00" : "19:00",
      intervaloInicio: "12:00",
      intervaloFim: "13:00",
      ativo: true,
    }))
  );

export const DEMO_CLIENTES: Cliente[] = [
  {
    id: "cli-matheus",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Matheus Oliveira",
    telefone: "(11) 99123-4567",
    email: "matheus@exemplo.com",
    observacoes: "Prefere máquina 2 nas laterais.",
    consentimentoWhatsapp: true,
    consentimentoWhatsappEm: `${DEMO_TODAY}T08:00:00-03:00`,
    createdAt: `${DEMO_TODAY}T08:00:00-03:00`,
  },
  {
    id: "cli-juliana",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Juliana Mendes",
    telefone: "(11) 98444-3210",
    consentimentoWhatsapp: true,
    consentimentoWhatsappEm: `${DEMO_TODAY}T08:30:00-03:00`,
    createdAt: `${DEMO_TODAY}T08:30:00-03:00`,
  },
  {
    id: "cli-pedro",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Pedro Henrique",
    telefone: "(11) 97210-8899",
    consentimentoWhatsapp: true,
    consentimentoWhatsappEm: `${DEMO_TODAY}T09:00:00-03:00`,
    createdAt: `${DEMO_TODAY}T09:00:00-03:00`,
  },
  {
    id: "cli-gabriel",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Gabriel Santos",
    telefone: "(11) 96555-0192",
    consentimentoWhatsapp: false,
    createdAt: `${DEMO_TODAY}T09:15:00-03:00`,
  },
];

export const DEMO_WHATSAPP_CONFIG: ConfiguracaoWhatsapp = {
  ativo: false,
  enviarConfirmacao: true,
  enviarLembrete24h: true,
  enviarCancelamento: true,
  enviarRemarcacao: true,
  mensagensUsadasMes: 42,
};

export function createInitialDemoAgendamentos(
  baseDate: string = DEMO_TODAY
): Agendamento[] {
  const amanha = addDaysToDateString(baseDate, 1);
  return [
    {
      id: "ag-demo-1",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      profissionalId: "prof-lucas",
      servicoId: "serv-combo",
      clienteId: "cli-matheus",
      clienteNome: "Matheus Oliveira",
      clienteTelefone: "(11) 99123-4567",
      inicio: buildSaoPauloIso(baseDate, "09:30"),
      fim: buildSaoPauloIso(baseDate, "10:30"),
      status: "confirmado",
      valorCentavos: 9900,
      observacoes: "Prefere máquina 2 nas laterais.",
      origem: "online",
    },
    {
      id: "ag-demo-2",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      profissionalId: "prof-camila",
      servicoId: "serv-hidratacao",
      clienteId: "cli-juliana",
      clienteNome: "Juliana Mendes",
      clienteTelefone: "(11) 98444-3210",
      inicio: buildSaoPauloIso(baseDate, "10:00"),
      fim: buildSaoPauloIso(baseDate, "11:00"),
      status: "em_atendimento",
      valorCentavos: 12000,
      origem: "recepcao",
    },
    {
      id: "ag-demo-3",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      profissionalId: "prof-rafael",
      servicoId: "serv-corte",
      clienteId: "cli-pedro",
      clienteNome: "Pedro Henrique",
      clienteTelefone: "(11) 97210-8899",
      inicio: buildSaoPauloIso(baseDate, "14:00"),
      fim: buildSaoPauloIso(baseDate, "14:30"),
      status: "pendente",
      valorCentavos: 6000,
      origem: "online",
    },
    {
      id: "ag-demo-4",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      profissionalId: "prof-lucas",
      servicoId: "serv-barba",
      clienteId: "cli-gabriel",
      clienteNome: "Gabriel Santos",
      clienteTelefone: "(11) 96555-0192",
      inicio: buildSaoPauloIso(baseDate, "15:30"),
      fim: buildSaoPauloIso(baseDate, "16:00"),
      status: "concluido",
      valorCentavos: 5000,
      origem: "online",
    },
    {
      id: "ag-demo-5",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      profissionalId: "prof-camila",
      servicoId: "serv-sobrancelha",
      clienteId: "cli-juliana",
      clienteNome: "Juliana Mendes",
      clienteTelefone: "(11) 98444-3210",
      inicio: buildSaoPauloIso(amanha, "11:00"),
      fim: buildSaoPauloIso(amanha, "11:30"),
      status: "confirmado",
      valorCentavos: 4500,
      origem: "online",
    },
  ];
}

export function createInitialDemoFinanceiro(
  baseDate: string = DEMO_TODAY
): LancamentoFinanceiro[] {
  return [
    {
      id: "fin-demo-1",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      agendamentoId: "ag-demo-4",
      descricao: "Barba Terapia — Gabriel Santos",
      valorCentavos: 5000,
      status: "pago",
      formaPagamento: "pix",
      vencimentoEm: baseDate,
      pagoEm: buildSaoPauloIso(baseDate, "16:05"),
    },
    {
      id: "fin-demo-2",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      agendamentoId: "ag-demo-1",
      descricao: "Combo Corte + Barba — Matheus Oliveira",
      valorCentavos: 9900,
      status: "pendente",
      vencimentoEm: baseDate,
    },
    {
      id: "fin-demo-3",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      agendamentoId: "ag-demo-2",
      descricao: "Hidratação Capilar Profunda — Juliana Mendes",
      valorCentavos: 12000,
      status: "pendente",
      vencimentoEm: baseDate,
    },
  ];
}

export const DEMO_BLOQUEIOS: BloqueioAgenda[] = [];
export const DEMO_WHATSAPP_LOGS: LogWhatsapp[] = [];
