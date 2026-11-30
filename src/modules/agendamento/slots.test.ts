import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCurrencyBRL,
  formatDuration,
  generateAvailableSlots,
} from "./slots.ts";
import type {
  Agendamento,
  BloqueioAgenda,
  DisponibilidadeSemanal,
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
];

test("gera horários disponíveis respeitando intervalo de almoço", () => {
  const slots = generateAvailableSlots({
    date: "2026-11-30",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    agendamentos: [],
    stepMinutes: 30,
  });

  assert.deepEqual(
    slots.map((s) => s.hora),
    ["09:00", "09:30", "10:00", "10:30", "12:00", "12:30"]
  );
});

test("remove horários ocupados por agendamentos ativos e inclui buffer", () => {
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

  // Serviço de 30 min + 10 min de buffer tentando iniciar às 09:00 colide com 09:30 (término c/ buffer 09:40)
  const slots = generateAvailableSlots({
    date: "2026-11-30",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 10 },
    disponibilidades,
    agendamentos,
    stepMinutes: 30,
  });

  assert.deepEqual(
    slots.map((s) => s.hora),
    ["10:00", "10:30", "12:00", "12:30"]
  );
});

test("agendamento cancelado libera novamente o horário", () => {
  const agendamentos: Agendamento[] = [
    {
      id: "ag-cancelado",
      estabelecimentoId: "est-1",
      profissionalId: "prof-1",
      servicoId: "serv-1",
      clienteNome: "Ana Souza",
      clienteTelefone: "11988887777",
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
    stepMinutes: 30,
  });

  assert.equal(slots.some((s) => s.hora === "09:30"), true);
});

test("bloqueio de agenda remove horários afetados e dia sem expediente retorna vazio", () => {
  const bloqueios: BloqueioAgenda[] = [
    {
      id: "bloq-1",
      profissionalId: "prof-1",
      inicio: "2026-11-30T12:00:00-03:00",
      fim: "2026-11-30T13:00:00-03:00",
      motivo: "Reunião externa",
    },
  ];

  const slotsSegunda = generateAvailableSlots({
    date: "2026-11-30",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    agendamentos: [],
    bloqueios,
    stepMinutes: 30,
  });

  assert.deepEqual(
    slotsSegunda.map((s) => s.hora),
    ["09:00", "09:30", "10:00", "10:30"]
  );

  // Domingo (2026-11-29) não tem disponibilidade cadastrada
  const slotsDomingo = generateAvailableSlots({
    date: "2026-11-29",
    profissionalId: "prof-1",
    servico: { duracaoMinutos: 30, bufferMinutos: 0 },
    disponibilidades,
    agendamentos: [],
    stepMinutes: 30,
  });

  assert.deepEqual(slotsDomingo, []);
});

test("formatadores de moeda e duração funcionam em pt-BR", () => {
  assert.match(formatCurrencyBRL(7500), /R\$\s?75,00/);
  assert.equal(formatDuration(45), "45 min");
  assert.equal(formatDuration(90), "1h 30min");
});
