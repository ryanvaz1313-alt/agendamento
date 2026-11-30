import type {
  Agendamento,
  BloqueioAgenda,
  DisponibilidadeSemanal,
  HorarioEstabelecimento,
  Profissional,
  Servico,
  SlotDisponivel,
  StatusAgendamento,
} from "./types";

const STATUS_QUE_LIBERAM_HORARIO = new Set<StatusAgendamento>([
  "cancelado",
  "nao_compareceu",
]);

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

export function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function buildSaoPauloIso(dateStr: string, timeStr: string): string {
  return `${dateStr}T${timeStr}:00-03:00`;
}

export function getWeekdayFromDate(dateStr: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    throw new Error(`Data inválida: "${dateStr}". Use YYYY-MM-DD.`);
  }

  const middayUtc = new Date(`${dateStr}T12:00:00Z`);
  return middayUtc.getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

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
  horariosEstabelecimento?: HorarioEstabelecimento[];
  agendamentos: Agendamento[];
  bloqueios?: BloqueioAgenda[];
  stepMinutes?: number;
  antecedenciaMinimaMinutos?: number;
  janelaMaximaDias?: number;
  excludeAgendamentoId?: string;
  nowMs?: number;
}

/**
 * Gera horários disponíveis para um profissional em uma data,
 * combinando expediente da empresa, escala individual, pausas,
 * bloqueios, agendamentos existentes (com buffer), antecedência mínima e janela máxima.
 */
export function generateAvailableSlots({
  date,
  profissionalId,
  servico,
  disponibilidades,
  horariosEstabelecimento,
  agendamentos,
  bloqueios = [],
  stepMinutes = 30,
  antecedenciaMinimaMinutos = 0,
  janelaMaximaDias,
  excludeAgendamentoId,
  nowMs,
}: GenerateSlotsInput): SlotDisponivel[] {
  if (servico.duracaoMinutos <= 0 || stepMinutes <= 0) {
    return [];
  }

  const weekday = getWeekdayFromDate(date);

  // Valida funcionamento da empresa no dia
  let companyOpenMin = 0;
  let companyCloseMin = 24 * 60;
  if (horariosEstabelecimento && horariosEstabelecimento.length > 0) {
    const horarioEmpresa = horariosEstabelecimento.find(
      (h) => h.diaSemana === weekday
    );
    if (!horarioEmpresa || !horarioEmpresa.aberto) {
      return [];
    }
    companyOpenMin = parseTimeToMinutes(horarioEmpresa.horaAbertura);
    companyCloseMin = parseTimeToMinutes(horarioEmpresa.horaFechamento);
  }

  // Valida janela máxima futura
  if (nowMs !== undefined && janelaMaximaDias !== undefined) {
    const dateEndMs = Date.parse(buildSaoPauloIso(date, "23:59"));
    const maxHorizonMs = nowMs + janelaMaximaDias * 24 * 60 * 60 * 1000;
    const dateStartMs = Date.parse(buildSaoPauloIso(date, "00:00"));
    if (dateStartMs > maxHorizonMs && dateEndMs > maxHorizonMs) {
      return [];
    }
  }

  const regraDia = disponibilidades.find(
    (item) =>
      item.profissionalId === profissionalId &&
      item.diaSemana === weekday &&
      item.ativo
  );

  if (!regraDia) {
    return [];
  }

  const startMin = Math.max(
    parseTimeToMinutes(regraDia.horaInicio),
    companyOpenMin
  );
  const endMin = Math.min(parseTimeToMinutes(regraDia.horaFim), companyCloseMin);
  if (endMin <= startMin) {
    return [];
  }

  const breakStartMin = regraDia.intervaloInicio
    ? parseTimeToMinutes(regraDia.intervaloInicio)
    : null;
  const breakEndMin = regraDia.intervaloFim
    ? parseTimeToMinutes(regraDia.intervaloFim)
    : null;

  const totalBlockMinutes =
    servico.duracaoMinutos + Math.max(0, servico.bufferMinutos);

  const busyRanges: Array<{ startMs: number; endMs: number }> = [];

  for (const ag of agendamentos) {
    if (ag.id === excludeAgendamentoId) continue;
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

  const minAllowedStartMs =
    nowMs !== undefined ? nowMs + antecedenciaMinimaMinutos * 60_000 : null;

  const slots: SlotDisponivel[] = [];

  for (
    let cursor = startMin;
    cursor + servico.duracaoMinutos <= endMin;
    cursor += stepMinutes
  ) {
    const slotEndServiceMin = cursor + servico.duracaoMinutos;
    const slotEndWithBufferMin = cursor + totalBlockMinutes;

    if (
      breakStartMin !== null &&
      breakEndMin !== null &&
      intervalsOverlap(cursor, slotEndServiceMin, breakStartMin, breakEndMin)
    ) {
      continue;
    }

    const hora = formatMinutesToTime(cursor);
    const inicioIso = buildSaoPauloIso(date, hora);
    const fimIso = buildSaoPauloIso(
      date,
      formatMinutesToTime(slotEndServiceMin)
    );

    const slotStartMs = Date.parse(inicioIso);
    const slotCheckEndMs = Date.parse(
      buildSaoPauloIso(date, formatMinutesToTime(slotEndWithBufferMin))
    );

    if (minAllowedStartMs !== null && slotStartMs < minAllowedStartMs) {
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
        profissionalId,
      });
    }
  }

  return slots;
}

/**
 * Modo "Primeiro disponível": consolida horários livres entre todos os profissionais
 * habilitados para o serviço e associa o primeiro profissional livre em cada horário.
 */
export function generateFirstAvailableSlots(params: {
  date: string;
  profissionais: Profissional[];
  servico: Pick<Servico, "id" | "duracaoMinutos" | "bufferMinutos">;
  disponibilidades: DisponibilidadeSemanal[];
  horariosEstabelecimento?: HorarioEstabelecimento[];
  agendamentos: Agendamento[];
  bloqueios?: BloqueioAgenda[];
  stepMinutes?: number;
  antecedenciaMinimaMinutos?: number;
  janelaMaximaDias?: number;
  nowMs?: number;
}): SlotDisponivel[] {
  const habilitados = params.profissionais.filter(
    (p) => p.ativo && p.servicoIds.includes(params.servico.id)
  );

  const byTime = new Map<string, SlotDisponivel>();

  for (const prof of habilitados) {
    const profSlots = generateAvailableSlots({
      date: params.date,
      profissionalId: prof.id,
      servico: params.servico,
      disponibilidades: params.disponibilidades,
      horariosEstabelecimento: params.horariosEstabelecimento,
      agendamentos: params.agendamentos,
      bloqueios: params.bloqueios,
      stepMinutes: params.stepMinutes,
      antecedenciaMinimaMinutos: params.antecedenciaMinimaMinutos,
      janelaMaximaDias: params.janelaMaximaDias,
      nowMs: params.nowMs,
    });

    for (const slot of profSlots) {
      if (!byTime.has(slot.hora)) {
        byTime.set(slot.hora, slot);
      }
    }
  }

  return Array.from(byTime.values()).sort((a, b) =>
    a.hora.localeCompare(b.hora)
  );
}

/**
 * Verifica se uma tentativa de reserva tem conflito com agendamentos ativos ou bloqueios.
 */
export function hasBookingConflict(params: {
  profissionalId: string;
  inicioIso: string;
  fimComBufferIso: string;
  agendamentos: Agendamento[];
  bloqueios?: BloqueioAgenda[];
  excludeAgendamentoId?: string;
}): boolean {
  const startMs = Date.parse(params.inicioIso);
  const endMs = Date.parse(params.fimComBufferIso);

  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return true;
  }

  for (const ag of params.agendamentos) {
    if (ag.id === params.excludeAgendamentoId) continue;
    if (ag.profissionalId !== params.profissionalId) continue;
    if (STATUS_QUE_LIBERAM_HORARIO.has(ag.status)) continue;

    if (
      intervalsOverlap(
        startMs,
        endMs,
        Date.parse(ag.inicio),
        Date.parse(ag.fim)
      )
    ) {
      return true;
    }
  }

  for (const bl of params.bloqueios ?? []) {
    if (bl.profissionalId !== params.profissionalId) continue;
    if (
      intervalsOverlap(startMs, endMs, Date.parse(bl.inicio), Date.parse(bl.fim))
    ) {
      return true;
    }
  }

  return false;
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

export function addDaysToDateString(dateStr: string, days: number): string {
  const dt = new Date(`${dateStr}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}
