"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEMO_BLOQUEIOS,
  DEMO_DISPONIBILIDADES,
  DEMO_ESTABELECIMENTO,
  DEMO_PROFISSIONAIS,
  DEMO_SERVICOS,
  createInitialDemoAgendamentos,
} from "./demo-data";
import {
  buildSaoPauloIso,
  formatMinutesToTime,
  parseTimeToMinutes,
} from "./slots";
import type {
  Agendamento,
  BloqueioAgenda,
  DisponibilidadeSemanal,
  Estabelecimento,
  Profissional,
  Servico,
  StatusAgendamento,
} from "./types";

const STORAGE_KEY = "agendafacil_demo_agendamentos_v1";

interface CreateAgendamentoInput {
  profissionalId: string;
  servicoId: string;
  date: string; // YYYY-MM-DD
  hora: string; // HH:mm
  clienteNome: string;
  clienteTelefone: string;
  observacoes?: string;
  origem?: "online" | "recepcao";
}

interface AgendamentoContextValue {
  today: string;
  estabelecimento: Estabelecimento;
  servicos: Servico[];
  profissionais: Profissional[];
  disponibilidades: DisponibilidadeSemanal[];
  bloqueios: BloqueioAgenda[];
  agendamentos: Agendamento[];
  criarAgendamento: (input: CreateAgendamentoInput) => Agendamento;
  atualizarStatus: (id: string, status: StatusAgendamento) => void;
  resetarDemo: () => void;
}

const AgendamentoContext = createContext<AgendamentoContextValue | null>(null);

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: Agendamento[] | null = null;
let fallbackCache: { date: string; data: Agendamento[] } | null = null;

function getDefaultData(initialToday: string): Agendamento[] {
  if (!fallbackCache || fallbackCache.date !== initialToday) {
    fallbackCache = {
      date: initialToday,
      data: createInitialDemoAgendamentos(initialToday),
    };
  }
  return fallbackCache.data;
}

function readClientSnapshot(initialToday: string): Agendamento[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = null;
      return getDefaultData(initialToday);
    }
    if (raw === cachedRaw && cachedParsed) {
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Agendamento[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedRaw = raw;
      cachedParsed = parsed;
      return parsed;
    }
  } catch {
    // Ignora falha de leitura no localStorage
  }
  return getDefaultData(initialToday);
}

function writeClientSnapshot(next: Agendamento[]) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedParsed = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignora falha de gravação no localStorage
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function AgendamentoProvider({
  children,
  initialToday,
}: {
  children: ReactNode;
  initialToday: string;
}) {
  const serverSnapshot = useMemo(
    () => getDefaultData(initialToday),
    [initialToday]
  );

  const agendamentos = useSyncExternalStore(
    subscribe,
    () => readClientSnapshot(initialToday),
    () => serverSnapshot
  );

  const criarAgendamento = useCallback(
    (input: CreateAgendamentoInput): Agendamento => {
      const servico = DEMO_SERVICOS.find((s) => s.id === input.servicoId);
      if (!servico) {
        throw new Error("Serviço selecionado não encontrado.");
      }

      const startMin = parseTimeToMinutes(input.hora);
      const endMin = startMin + servico.duracaoMinutos;

      const novo: Agendamento = {
        id: `ag-${Date.now()}`,
        estabelecimentoId: DEMO_ESTABELECIMENTO.id,
        profissionalId: input.profissionalId,
        servicoId: input.servicoId,
        clienteNome: input.clienteNome.trim(),
        clienteTelefone: input.clienteTelefone.trim(),
        inicio: buildSaoPauloIso(input.date, input.hora),
        fim: buildSaoPauloIso(input.date, formatMinutesToTime(endMin)),
        status: "confirmado",
        valorCentavos: servico.precoCentavos,
        observacoes: input.observacoes?.trim() || undefined,
        origem: input.origem ?? "online",
      };

      const atual = readClientSnapshot(initialToday);
      writeClientSnapshot([...atual, novo]);
      return novo;
    },
    [initialToday]
  );

  const atualizarStatus = useCallback(
    (id: string, status: StatusAgendamento) => {
      const atual = readClientSnapshot(initialToday);
      writeClientSnapshot(
        atual.map((item) => (item.id === id ? { ...item, status } : item))
      );
    },
    [initialToday]
  );

  const resetarDemo = useCallback(() => {
    cachedRaw = null;
    cachedParsed = null;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro de limpeza do localStorage
    }
    listeners.forEach((listener) => listener());
  }, []);

  return (
    <AgendamentoContext.Provider
      value={{
        today: initialToday,
        estabelecimento: DEMO_ESTABELECIMENTO,
        servicos: DEMO_SERVICOS,
        profissionais: DEMO_PROFISSIONAIS,
        disponibilidades: DEMO_DISPONIBILIDADES,
        bloqueios: DEMO_BLOQUEIOS,
        agendamentos,
        criarAgendamento,
        atualizarStatus,
        resetarDemo,
      }}
    >
      {children}
    </AgendamentoContext.Provider>
  );
}

export function useAgendamentoStore() {
  const ctx = useContext(AgendamentoContext);
  if (!ctx) {
    throw new Error(
      "useAgendamentoStore deve ser usado dentro de AgendamentoProvider."
    );
  }
  return ctx;
}
