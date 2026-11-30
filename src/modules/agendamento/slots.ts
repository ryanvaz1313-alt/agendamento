import type {
  Agendamento,
  BloqueioAgenda,
  DisponibilidadeSemanal,
  Servico,
  SlotDisponivel,
  StatusAgendamento,
} from "./types";

const STATUS_QUE_LIBERAM_HORARIO = new Set<StatusAgendamento>([
  "cancelado",
  "nao_compareceu",
]);

/**
 * Converte "HH:mm" em minutos desde 00:00.
 */
export function parseTimeToMinutes(time: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!match) {
    throw new Error(`Horário inválido: "${time}". Use o formato HH:mm.`);
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error(`Horário fora do intervalo válido: "${time}".`);
  }

  return hours * 60 + minutes;
}

/**
 * Formata minutos desde 00:00 para "HH:mm".
 */
export function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Cria um timestamp ISO 8601 fixado no fuso America/Sao_Paulo (-03:00).
 */
export function buildSaoPauloIso(dateStr: string, timeStr: string): string {
  return `${dateStr}T${timeStr}:00-03:00`;
}

/**
 * Retorna o dia da semana (0..6) de uma data YYYY-MM-DD sem depender do fuso da máquina.
 */
export function getWeekdayFromDate(dateStr: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    throw new Error(`Data inválida: "${dateStr}". Use YYYY-MM-DD.`);
  }

  const middayUtc = new Date(`${dateStr}T12:00:00Z`);
  return middayUtc.getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Verifica se dois intervalos [aStart, aEnd) e [bStart, bEnd) se sobrepõem.
 */
export function intervalsOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number
): boolean {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

export interface GenerateSlotsInput {
  date: string; // YYYY-MM-DD
  profissionalId: string;
  servico: Pick<Servico, "duracaoMinutos" | "bufferMinutos">;
  disponibilidades: DisponibilidadeSemanal[];
  agendamentos: Agendamento[];
  bloqueios?: BloqueioAgenda[];
  stepMinutes?: number;
  nowMs?: number;
}

/**
 * Gera os horários disponíveis para um profissional em determinada data,
 * considerando expediente, intervalo/almoço, bloqueios e agendamentos ativos
 * (incluindo buffer pós-atendimento do serviço).
 */
export function generateAvailableSlots({
  date,
  profissionalId,
  servico,
  disponibilidades,
  agendamentos,
  bloqueios = [],
  stepMinutes = 30,
  nowMs,
}: GenerateSlotsInput): SlotDisponivel[] {
  if (servico.duracaoMinutos <= 0 || stepMinutes <= 0) {
    return [];
  }

  const weekday = getWeekdayFromDate(date);
  const regraDia = disponibilidades.find(
    (item) =>
      item.profissionalId === profissionalId &&
      item.diaSemana === weekday &&
      item.ativo
  );

  if (!regraDia) {
    return [];
  }

  const startMin = parseTimeToMinutes(regraDia.horaInicio);
  const endMin = parseTimeToMinutes(regraDia.horaFim);
  const breakStartMin = regraDia.intervaloInicio
    ? parseTimeToMinutes(regraDia.intervaloInicio)
    : null;
  const breakEndMin = regraDia.intervaloFim
    ? parseTimeToMinutes(regraDia.intervaloFim)
    : null;

  const totalBlockMinutes = servico.duracaoMinutos + Math.max(0, servico.bufferMinutos);

  const busyRanges: Array<{ startMs: number; endMs: number }> = [];

  for (const ag of agendamentos) {
    if (ag.profissionalId !== profissionalId) continue;
    if (STATUS_QUE_LIBERAM_HORARIO.has(ag.status)) continue;

    const startMs = Date.parse(ag.inicio);
    const endMs = Date.parse(ag.fim);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
      busyRanges.push({ startMs, endMs });
    }
  }

  for (const bl of bloqueios) {
    if (bl.profissionalId !== profissionalId) continue;
    const startMs = Date.parse(bl.inicio);
    const endMs = Date.parse(bl.fim);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
      busyRanges.push({ startMs, endMs });
    }
  }

  const slots: SlotDisponivel[] = [];

  for (let cursor = startMin; cursor + servico.duracaoMinutos <= endMin; cursor += stepMinutes) {
    const slotEndServiceMin = cursor + servico.duracaoMinutos;
    const slotEndWithBufferMin = cursor + totalBlockMinutes;

    // Intervalo de almoço/pausa não pode colidir com o atendimento
    if (
      breakStartMin !== null &&
      breakEndMin !== null &&
      intervalsOverlap(cursor, slotEndServiceMin, breakStartMin, breakEndMin)
    ) {
      continue;
    }

    const hora = formatMinutesToTime(cursor);
    const inicioIso = buildSaoPauloIso(date, hora);
    const fimIso = buildSaoPauloIso(date, formatMinutesToTime(slotEndServiceMin));

    const slotStartMs = Date.parse(inicioIso);
    const slotCheckEndMs = Date.parse(
      buildSaoPauloIso(date, formatMinutesToTime(slotEndWithBufferMin))
    );

    if (nowMs !== undefined && slotStartMs <= nowMs) {
      continue;
    }

    const hasConflict = busyRanges.some((range) =>
      intervalsOverlap(slotStartMs, slotCheckEndMs, range.startMs, range.endMs)
    );

    if (!hasConflict) {
      slots.push({
        hora,
        inicioIso,
        fimIso,
      });
    }
  }

  return slots;
}

export function formatCurrencyBRL(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(centavos / 100);
}

export function formatDuration(minutos: number): string {
  if (minutos < 60) {
    return `${minutos} min`;
  }
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
}

export function formatHourFromIso(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function getDateStringFromIso(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}
