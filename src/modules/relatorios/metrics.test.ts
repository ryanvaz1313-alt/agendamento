import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateDashboardMetrics,
  calculateFinancialSummary,
  calculateReportMetrics,
} from "./metrics.ts";
import type {
  Agendamento,
  Cliente,
  LancamentoFinanceiro,
  Profissional,
  Servico,
} from "../agendamento/types.ts";

const servicos: Servico[] = [
  {
    id: "s1",
    estabelecimentoId: "e1",
    nome: "Corte",
    descricao: "",
    duracaoMinutos: 30,
    bufferMinutos: 0,
    precoCentavos: 6000,
    ativo: true,
  },
];

const profissionais: Profissional[] = [
  {
    id: "p1",
    estabelecimentoId: "e1",
    nome: "Lucas",
    especialidade: "Barbeiro",
    corAgenda: "#2563EB",
    ativo: true,
    servicoIds: ["s1"],
  },
];

const clientes: Cliente[] = [
  {
    id: "c1",
    estabelecimentoId: "e1",
    nome: "João",
    telefone: "(11) 99999-0001",
    consentimentoWhatsapp: true,
    createdAt: "2026-11-30T08:00:00-03:00",
  },
];

const agendamentos: Agendamento[] = [
  {
    id: "a1",
    estabelecimentoId: "e1",
    profissionalId: "p1",
    servicoId: "s1",
    clienteId: "c1",
    clienteNome: "João",
    clienteTelefone: "11999990001",
    inicio: "2026-11-30T10:00:00-03:00",
    fim: "2026-11-30T10:30:00-03:00",
    status: "concluido",
    valorCentavos: 6000,
    origem: "online",
  },
  {
    id: "a2",
    estabelecimentoId: "e1",
    profissionalId: "p1",
    servicoId: "s1",
    clienteId: "c1",
    clienteNome: "João",
    clienteTelefone: "11999990001",
    inicio: "2026-11-30T14:00:00-03:00",
    fim: "2026-11-30T14:30:00-03:00",
    status: "pendente",
    valorCentavos: 6000,
    origem: "online",
  },
  {
    id: "a3",
    estabelecimentoId: "e1",
    profissionalId: "p1",
    servicoId: "s1",
    clienteNome: "Maria",
    clienteTelefone: "11988880002",
    inicio: "2026-11-30T15:00:00-03:00",
    fim: "2026-11-30T15:30:00-03:00",
    status: "cancelado",
    valorCentavos: 6000,
    origem: "online",
  },
];

test("calcula corretamente KPIs do dashboard, financeiro e relatórios", () => {
  const dash = calculateDashboardMetrics("2026-11-30", agendamentos, clientes);
  assert.equal(dash.hojeTotal, 2);
  assert.equal(dash.pendentes, 1);
  assert.equal(dash.cancelamentos, 1);
  assert.equal(dash.faturamentoEstimadoHojeCentavos, 12000);

  const lancamentos: LancamentoFinanceiro[] = [
    {
      id: "f1",
      estabelecimentoId: "e1",
      agendamentoId: "a1",
      descricao: "Corte",
      valorCentavos: 6000,
      status: "pago",
      vencimentoEm: "2026-11-30",
    },
    {
      id: "f2",
      estabelecimentoId: "e1",
      agendamentoId: "a2",
      descricao: "Corte",
      valorCentavos: 6000,
      status: "pendente",
      vencimentoEm: "2026-11-30",
    },
  ];
  const fin = calculateFinancialSummary(lancamentos, agendamentos);
  assert.equal(fin.totalRecebidoCentavos, 6000);
  assert.equal(fin.totalPendenteCentavos, 6000);
  assert.equal(fin.atendimentosConcluidos, 1);

  const rep = calculateReportMetrics(agendamentos, servicos, profissionais);
  assert.equal(rep.totalAgendamentos, 3);
  assert.equal(rep.taxaCancelamentoPercent, 33);
  assert.equal(rep.clientesRecorrentes, 1);
  assert.equal(rep.servicosMaisProcurados[0]?.quantidade, 2);
});
