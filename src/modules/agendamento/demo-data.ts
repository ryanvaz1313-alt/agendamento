import type {
  Agendamento,
  BloqueioAgenda,
  DisponibilidadeSemanal,
  Estabelecimento,
  Profissional,
  Servico,
} from "./types";
import { buildSaoPauloIso, getDateStringFromIso } from "./slots";

export const DEMO_TODAY = getDateStringFromIso(new Date().toISOString());

export const DEMO_ESTABELECIMENTO: Estabelecimento = {
  id: "est-studio-vaz",
  nome: "Studio Vaz — Beleza & Barbearia",
  slug: "studio-vaz",
  telefone: "(11) 99842-1100",
  endereco: "Rua Augusta, 1420 — Consolação, São Paulo/SP",
  fusoHorario: "America/Sao_Paulo",
  intervaloGradeMinutos: 30,
};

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
    corAgenda: "#0f766e",
    ativo: true,
    servicoIds: ["serv-corte", "serv-barba", "serv-combo"],
  },
  {
    id: "prof-camila",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Camila Ferreira",
    especialidade: "Visagista & Estética",
    corAgenda: "#0369a1",
    ativo: true,
    servicoIds: ["serv-corte", "serv-sobrancelha", "serv-hidratacao"],
  },
  {
    id: "prof-rafael",
    estabelecimentoId: DEMO_ESTABELECIMENTO.id,
    nome: "Rafael Costa",
    especialidade: "Barbeiro & Estilo",
    corAgenda: "#b45309",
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
      horaInicio: diaSemana === 6 ? "09:00" : "09:00",
      horaFim: diaSemana === 6 ? "16:00" : "19:00",
      intervaloInicio: "12:00",
      intervaloFim: "13:00",
      ativo: true,
    }))
  );

export const DEMO_BLOQUEIOS: BloqueioAgenda[] = [];

export function createInitialDemoAgendamentos(
  baseDate: string = DEMO_TODAY
): Agendamento[] {
  return [
    {
      id: "ag-demo-1",
      estabelecimentoId: DEMO_ESTABELECIMENTO.id,
      profissionalId: "prof-lucas",
      servicoId: "serv-combo",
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
      clienteNome: "Gabriel Santos",
      clienteTelefone: "(11) 96555-0192",
      inicio: buildSaoPauloIso(baseDate, "15:30"),
      fim: buildSaoPauloIso(baseDate, "16:00"),
      status: "concluido",
      valorCentavos: 5000,
      origem: "online",
    },
  ];
}
