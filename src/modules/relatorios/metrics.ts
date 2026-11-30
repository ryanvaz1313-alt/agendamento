import { getDateStringFromIso } from "../agendamento/slots.ts";
import type {
  Agendamento,
  Cliente,
  LancamentoFinanceiro,
  Profissional,
  Servico,
} from "../agendamento/types.ts";

export interface DashboardMetrics {
  hojeTotal: number;
  pendentes: number;
  cancelamentos: number;
  totalClientes: number;
  faturamentoEstimadoHojeCentavos: number;
  taxaConfirmacaoPercent: number;
}

export function calculateDashboardMetrics(
  today: string,
  agendamentos: Agendamento[],
  clientes: Cliente[]
): DashboardMetrics {
  const doDia = agendamentos.filter(
    (ag) => getDateStringFromIso(ag.inicio) === today
  );
  const ativosHoje = doDia.filter(
    (ag) => ag.status !== "cancelado" && ag.status !== "nao_compareceu"
  );

  const pendentes = agendamentos.filter((ag) => ag.status === "pendente").length;
  const cancelamentos = agendamentos.filter(
    (ag) => ag.status === "cancelado"
  ).length;

  const faturamentoEstimadoHojeCentavos = ativosHoje.reduce(
    (acc, item) => acc + item.valorCentavos,
    0
  );

  const totalConsiderados = agendamentos.length || 1;
  const confirmadosOuConcluidos = agendamentos.filter(
    (ag) =>
      ag.status === "confirmado" ||
      ag.status === "em_atendimento" ||
      ag.status === "concluido"
  ).length;

  return {
    hojeTotal: ativosHoje.length,
    pendentes,
    cancelamentos,
    totalClientes: clientes.length,
    faturamentoEstimadoHojeCentavos,
    taxaConfirmacaoPercent: Math.round(
      (confirmadosOuConcluidos / totalConsiderados) * 100
    ),
  };
}

export interface FinancialSummary {
  totalRecebidoCentavos: number;
  totalPendenteCentavos: number;
  atendimentosConcluidos: number;
  ticketMedioCentavos: number;
}

export function calculateFinancialSummary(
  lancamentos: LancamentoFinanceiro[],
  agendamentos: Agendamento[]
): FinancialSummary {
  const recebidos = lancamentos.filter((l) => l.status === "pago");
  const pendentes = lancamentos.filter((l) => l.status === "pendente");

  const totalRecebidoCentavos = recebidos.reduce(
    (sum, item) => sum + item.valorCentavos,
    0
  );
  const totalPendenteCentavos = pendentes.reduce(
    (sum, item) => sum + item.valorCentavos,
    0
  );
  const atendimentosConcluidos = agendamentos.filter(
    (a) => a.status === "concluido"
  ).length;

  const ticketMedioCentavos =
    recebidos.length > 0
      ? Math.round(totalRecebidoCentavos / recebidos.length)
      : 0;

  return {
    totalRecebidoCentavos,
    totalPendenteCentavos,
    atendimentosConcluidos,
    ticketMedioCentavos,
  };
}

export interface ReportMetrics {
  totalAgendamentos: number;
  taxaCancelamentoPercent: number;
  clientesRecorrentes: number;
  servicosMaisProcurados: Array<{
    servicoId: string;
    nome: string;
    quantidade: number;
    receitaCentavos: number;
  }>;
  profissionaisRanking: Array<{
    profissionalId: string;
    nome: string;
    atendimentos: number;
    receitaCentavos: number;
  }>;
}

export function calculateReportMetrics(
  agendamentos: Agendamento[],
  servicos: Servico[],
  profissionais: Profissional[]
): ReportMetrics {
  const totalAgendamentos = agendamentos.length;
  const cancelados = agendamentos.filter(
    (a) => a.status === "cancelado" || a.status === "nao_compareceu"
  ).length;

  const taxaCancelamentoPercent =
    totalAgendamentos > 0
      ? Math.round((cancelados / totalAgendamentos) * 100)
      : 0;

  // Recorrência por telefone normalizado
  const visitsByPhone = new Map<string, number>();
  for (const ag of agendamentos) {
    if (ag.status === "cancelado") continue;
    const phoneKey = ag.clienteTelefone.replace(/\D/g, "");
    visitsByPhone.set(phoneKey, (visitsByPhone.get(phoneKey) ?? 0) + 1);
  }
  const clientesRecorrentes = Array.from(visitsByPhone.values()).filter(
    (count) => count >= 2
  ).length;

  const servMap = new Map<
    string,
    { quantidade: number; receitaCentavos: number }
  >();
  const profMap = new Map<
    string,
    { atendimentos: number; receitaCentavos: number }
  >();

  for (const ag of agendamentos) {
    if (ag.status === "cancelado") continue;

    const prevS = servMap.get(ag.servicoId) ?? {
      quantidade: 0,
      receitaCentavos: 0,
    };
    servMap.set(ag.servicoId, {
      quantidade: prevS.quantidade + 1,
      receitaCentavos: prevS.receitaCentavos + ag.valorCentavos,
    });

    const prevP = profMap.get(ag.profissionalId) ?? {
      atendimentos: 0,
      receitaCentavos: 0,
    };
    profMap.set(ag.profissionalId, {
      atendimentos: prevP.atendimentos + 1,
      receitaCentavos: prevP.receitaCentavos + ag.valorCentavos,
    });
  }

  const servicosMaisProcurados = Array.from(servMap.entries())
    .map(([servicoId, stats]) => ({
      servicoId,
      nome: servicos.find((s) => s.id === servicoId)?.nome ?? "Serviço",
      ...stats,
    }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const profissionaisRanking = Array.from(profMap.entries())
    .map(([profissionalId, stats]) => ({
      profissionalId,
      nome:
        profissionais.find((p) => p.id === profissionalId)?.nome ??
        "Profissional",
      ...stats,
    }))
    .sort((a, b) => b.atendimentos - a.atendimentos);

  return {
    totalAgendamentos,
    taxaCancelamentoPercent,
    clientesRecorrentes,
    servicosMaisProcurados,
    profissionaisRanking,
  };
}
