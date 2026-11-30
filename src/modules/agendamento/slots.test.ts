import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCurrencyBRL,
  formatDuration,
  generateAvailableSlots,
  generateFirstAvailableSlots,
  hasBookingConflict,
} from "./slots.ts";
import type {
  Agendamento,
  BloqueioAgenda,
  DisponibilidadeSemanal,
  HorarioEstabelecimento,
  Profissional,
} from "./types.ts";

const disponibilidades: DisponibilidadeSemanal[] = [
  {
    id: "disp-seg",
    profissionalId: "prof-1",
    diaSemana: 1, // Segunda-feira (2026-11-30)
    horaInicio: "09:00",
    horaFim: "13:00",
    intervaloInicio: "11:00",
    intervaloFim: "12:00",
    ativo: true,
  },
  {
    id: "disp-seg-2",
    profissionalId: "prof-2",
    diaSemana: 1,
    horaInicio: "10:00",
    horaFim: "12:00",
    ativo: true,
  },
];

const horariosEmpresa: HorarioEstabelecimento[] = [
  { diaSemana: 0, horaAbertura: "09:00", horaFechamento: "13:00", aberto: false },
  { diaSemana: 1, horaAbertura: "09:30", horaFechamento: "13:00", aberto: true },
];

test("gera horários respeitando expediente da empresa e intervalo de almoço", () => {
  const slots = generateAvailableSlots({
    date: "2026-11-30",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    horariosEstabelecimento: horariosEmpresa,
    agendamentos: [],
    stepMinutes: 30,
  });

  // 09:00 fica fora porque empresa abre às 09:30
  assert.deepEqual(
    slots.map((s) => s.hora),
    ["09:30", "10:00", "10:30", "12:00", "12:30"]
  );
});

test("respeita antecedência mínima e janela máxima futura", () => {
  const nowMs = Date.parse("2026-11-30T09:15:00-03:00");
  const slots = generateAvailableSlots({
    date: "2026-11-30",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    agendamentos: [],
    stepMinutes: 30,
    antecedenciaMinimaMinutos: 60, // só após 10:15
    janelaMaximaDias: 30,
    nowMs,
  });

  assert.deepEqual(
    slots.map((s) => s.hora),
    ["10:30", "12:00", "12:30"]
  );

  // Data muito distante além da janela máxima retorna vazio
  const slotsDistantes = generateAvailableSlots({
    date: "2027-03-01",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    agendamentos: [],
    janelaMaximaDias: 30,
    nowMs,
  });
  assert.deepEqual(slotsDistantes, []);
});

test("detecta conflito concorrente e permite remarcação ignorando o próprio ID", () => {
  const agendamentos: Agendamento[] = [
    {
      id: "ag-1",
      estabelecimentoId: "est-1",
      profissionalId: "prof-1",
      servicoId: "serv-1",
      clienteNome: "Carlos Silva",
      clienteTelefone: "11999990000",
      inicio: "2026-11-30T09:30:00-03:00",
      fim: "2026-11-30T10:00:00-03:00",
      status: "confirmado",
      valorCentavos: 5000,
      origem: "online",
    },
  ];

  // Tentativa concorrente no mesmo intervalo deve acusar conflito
  assert.equal(
    hasBookingConflict({
      profissionalId: "prof-1",
      inicioIso: "2026-11-30T09:30:00-03:00",
      fimComBufferIso: "2026-11-30T10:00:00-03:00",
      agendamentos,
    }),
    true
  );

  // Remarcação do próprio ag-1 não conflita consigo mesmo
  assert.equal(
    hasBookingConflict({
      profissionalId: "prof-1",
      inicioIso: "2026-11-30T09:30:00-03:00",
      fimComBufferIso: "2026-11-30T10:00:00-03:00",
      agendamentos,
      excludeAgendamentoId: "ag-1",
    }),
    false
  );
});

test("modo primeiro disponível consolida horários livres entre profissionais", () => {
  const profissionais: Profissional[] = [
    {
      id: "prof-1",
      estabelecimentoId: "est-1",
      nome: "Lucas",
      especialidade: "Barbeiro",
      corAgenda: "#2563EB",
      ativo: true,
      servicoIds: ["serv-1"],
    },
    {
      id: "prof-2",
      estabelecimentoId: "est-1",
      nome: "Rafael",
      especialidade: "Barbeiro",
      corAgenda: "#09090B",
      ativo: true,
      servicoIds: ["serv-1"],
    },
  ];

  // prof-1 ocupado às 10:00, mas prof-2 está livre às 10:00
  const agendamentos: Agendamento[] = [
    {
      id: "ag-ocupado",
      estabelecimentoId: "est-1",
      profissionalId: "prof-1",
      servicoId: "serv-1",
      clienteNome: "João",
      clienteTelefone: "11988887777",
      inicio: "2026-11-30T10:00:00-03:00",
      fim: "2026-11-30T10:30:00-03:00",
      status: "confirmado",
      valorCentavos: 5000,
      origem: "online",
    },
  ];

  const slots = generateFirstAvailableSlots({
    date: "2026-11-30",
    profissionais,
    servico: { id: "serv-1", duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    agendamentos,
    stepMinutes: 30,
  });

  const slot10 = slots.find((s) => s.hora === "10:00");
  assert.ok(slot10);
  assert.equal(slot10.profissionalId, "prof-2");
});

test("bloqueio de agenda remove horários afetados e agendamento cancelado libera", () => {
  const bloqueios: BloqueioAgenda[] = [
    {
      id: "bloq-1",
      profissionalId: "prof-1",
      inicio: "2026-11-30T12:00:00-03:00",
      fim: "2026-11-30T13:00:00-03:00",
    },
  ];
  const agendamentos: Agendamento[] = [
    {
      id: "ag-canc",
      estabelecimentoId: "est-1",
      profissionalId: "prof-1",
      servicoId: "serv-1",
      clienteNome: "Ana",
      clienteTelefone: "11977776666",
      inicio: "2026-11-30T09:30:00-03:00",
      fim: "2026-11-30T10:00:00-03:00",
      status: "cancelado",
      valorCentavos: 5000,
      origem: "online",
    },
  ];

  const slots = generateAvailableSlots({
    date: "2026-11-30",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    agendamentos,
    bloqueios,
    stepMinutes: 30,
  });

  assert.deepEqual(
    slots.map((s) => s.hora),
    ["09:00", "09:30", "10:00", "10:30"]
  );
  assert.match(formatCurrencyBRL(7500), /R\$\s?75,00/);
  assert.equal(formatDuration(90), "1h 30min");
});
