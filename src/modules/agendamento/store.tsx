"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { canAddActiveProfessional } from "@/modules/assinaturas/plans";
import { prepareWhatsappNotification } from "@/modules/whatsapp/service";
import {
  DEMO_BLOQUEIOS,
  DEMO_CLIENTES,
  DEMO_DISPONIBILIDADES,
  DEMO_ESTABELECIMENTO,
  DEMO_HORARIOS_ESTABELECIMENTO,
  DEMO_PROFISSIONAIS,
  DEMO_SERVICOS,
  DEMO_WHATSAPP_CONFIG,
  DEMO_WHATSAPP_LOGS,
  createInitialDemoAgendamentos,
  createInitialDemoFinanceiro,
} from "./demo-data";
import {
  buildSaoPauloIso,
  formatMinutesToTime,
  hasBookingConflict,
  parseTimeToMinutes,
} from "./slots";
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
  StatusAgendamento,
  StatusFinanceiro,
} from "./types";

const STORAGE_KEY = "vaz_agendamento_demo_state_v2";

interface PersistedDemoState {
  estabelecimento: Estabelecimento;
  horariosEstabelecimento: HorarioEstabelecimento[];
  servicos: Servico[];
  profissionais: Profissional[];
  disponibilidades: DisponibilidadeSemanal[];
  bloqueios: BloqueioAgenda[];
  clientes: Cliente[];
  agendamentos: Agendamento[];
  financeiro: LancamentoFinanceiro[];
  whatsappConfig: ConfiguracaoWhatsapp;
  whatsappLogs: LogWhatsapp[];
}

export interface CreateAgendamentoInput {
  profissionalId: string;
  servicoId: string;
  date: string; // YYYY-MM-DD
  hora: string; // HH:mm
  clienteNome: string;
  clienteTelefone: string;
  observacoes?: string;
  consentimentoWhatsapp?: boolean;
  origem?: "online" | "recepcao";
}

interface AgendamentoContextValue extends PersistedDemoState {
  today: string;
  criarAgendamento: (input: CreateAgendamentoInput) => Agendamento;
  remarcarAgendamento: (
    id: string,
    novaData: string,
    novaHora: string,
    novoProfissionalId?: string
  ) => void;
  atualizarStatus: (
    id: string,
    status: StatusAgendamento,
    motivo?: string
  ) => void;
  adicionarBloqueio: (input: Omit<BloqueioAgenda, "id">) => void;
  removerBloqueio: (id: string) => void;
  salvarServico: (input: Omit<Servico, "id" | "estabelecimentoId"> & { id?: string }) => void;
  alternarServicoAtivo: (id: string) => void;
  salvarProfissional: (
    input: Omit<Profissional, "id" | "estabelecimentoId"> & { id?: string }
  ) => void;
  alternarProfissionalAtivo: (id: string) => void;
  salvarDisponibilidadeProfissional: (
    profissionalId: string,
    regras: DisponibilidadeSemanal[]
  ) => void;
  salvarCliente: (
    input: Omit<Cliente, "id" | "estabelecimentoId" | "createdAt"> & { id?: string }
  ) => void;
  atualizarLancamento: (
    id: string,
    status: StatusFinanceiro,
    formaPagamento?: LancamentoFinanceiro["formaPagamento"]
  ) => void;
  adicionarLancamentoManual: (input: {
    descricao: string;
    valorCentavos: number;
    vencimentoEm: string;
    status: StatusFinanceiro;
  }) => void;
  atualizarEstabelecimento: (patch: Partial<Estabelecimento>) => void;
  atualizarHorariosEstabelecimento: (horarios: HorarioEstabelecimento[]) => void;
  atualizarWhatsappConfig: (patch: Partial<ConfiguracaoWhatsapp>) => void;
  resetarDemo: () => void;
}

const AgendamentoContext = createContext<AgendamentoContextValue | null>(null);

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: PersistedDemoState | null = null;
let defaultCache: { date: string; state: PersistedDemoState } | null = null;

function buildDefaultState(initialToday: string): PersistedDemoState {
  if (!defaultCache || defaultCache.date !== initialToday) {
    defaultCache = {
      date: initialToday,
      state: {
        estabelecimento: DEMO_ESTABELECIMENTO,
        horariosEstabelecimento: DEMO_HORARIOS_ESTABELECIMENTO,
        servicos: DEMO_SERVICOS,
        profissionais: DEMO_PROFISSIONAIS,
        disponibilidades: DEMO_DISPONIBILIDADES,
        bloqueios: DEMO_BLOQUEIOS,
        clientes: DEMO_CLIENTES,
        agendamentos: createInitialDemoAgendamentos(initialToday),
        financeiro: createInitialDemoFinanceiro(initialToday),
        whatsappConfig: DEMO_WHATSAPP_CONFIG,
        whatsappLogs: DEMO_WHATSAPP_LOGS,
      },
    };
  }
  return defaultCache.state;
}

function readSnapshot(initialToday: string): PersistedDemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = null;
      return buildDefaultState(initialToday);
    }
    if (raw === cachedRaw && cachedParsed) {
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as PersistedDemoState;
    if (parsed && Array.isArray(parsed.agendamentos)) {
      cachedRaw = raw;
      cachedParsed = parsed;
      return parsed;
    }
  } catch {
    // Ignora falha de leitura
  }
  return buildDefaultState(initialToday);
}

function writeSnapshot(next: PersistedDemoState) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedParsed = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignora falha de escrita
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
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
    () => buildDefaultState(initialToday),
    [initialToday]
  );

  const state = useSyncExternalStore(
    subscribe,
    () => readSnapshot(initialToday),
    () => serverSnapshot
  );

  const mutate = useCallback(
    (updater: (current: PersistedDemoState) => PersistedDemoState) => {
      const current = readSnapshot(initialToday);
      const next = updater(current);
      writeSnapshot(next);
    },
    [initialToday]
  );

  const criarAgendamento = useCallback(
    (input: CreateAgendamentoInput): Agendamento => {
      const current = readSnapshot(initialToday);
      const servico = current.servicos.find((s) => s.id === input.servicoId);
      if (!servico) {
        throw new Error("Serviço selecionado não encontrado.");
      }

      const startMin = parseTimeToMinutes(input.hora);
      const endMin = startMin + servico.duracaoMinutos;
      const endWithBufferMin = endMin + Math.max(0, servico.bufferMinutos);

      const inicioIso = buildSaoPauloIso(input.date, input.hora);
      const fimIso = buildSaoPauloIso(input.date, formatMinutesToTime(endMin));
      const fimComBufferIso = buildSaoPauloIso(
        input.date,
        formatMinutesToTime(endWithBufferMin)
      );

      if (
        hasBookingConflict({
          profissionalId: input.profissionalId,
          inicioIso,
          fimComBufferIso,
          agendamentos: current.agendamentos,
          bloqueios: current.bloqueios,
        })
      ) {
        throw new Error(
          "Este horário acabou de ser ocupado. Escolha outro horário disponível."
        );
      }

      const normalizedPhone = input.clienteTelefone.replace(/\D/g, "");
      const existingClient = current.clientes.find(
        (c) => c.telefone.replace(/\D/g, "") === normalizedPhone
      );

      const clientId = existingClient?.id ?? `cli-${Date.now()}`;
      const consent = Boolean(
        input.consentimentoWhatsapp ?? existingClient?.consentimentoWhatsapp
      );
      const nowIso = new Date().toISOString();

      const updatedClientes = existingClient
        ? current.clientes.map((c) =>
            c.id === existingClient.id
              ? {
                  ...c,
                  nome: input.clienteNome.trim(),
                  consentimentoWhatsapp: consent,
                  consentimentoWhatsappEm:
                    consent && !c.consentimentoWhatsappEm
                      ? nowIso
                      : c.consentimentoWhatsappEm,
                }
              : c
          )
        : [
            ...current.clientes,
            {
              id: clientId,
              estabelecimentoId: current.estabelecimento.id,
              nome: input.clienteNome.trim(),
              telefone: input.clienteTelefone.trim(),
              consentimentoWhatsapp: consent,
              consentimentoWhatsappEm: consent ? nowIso : undefined,
              createdAt: nowIso,
            },
          ];

      const status: StatusAgendamento =
        current.estabelecimento.confirmacaoAutomatica
          ? "confirmado"
          : "pendente";

      const novo: Agendamento = {
        id: `ag-${Date.now()}`,
        estabelecimentoId: current.estabelecimento.id,
        profissionalId: input.profissionalId,
        servicoId: input.servicoId,
        clienteId: clientId,
        clienteNome: input.clienteNome.trim(),
        clienteTelefone: input.clienteTelefone.trim(),
        inicio: inicioIso,
        fim: fimIso,
        status,
        valorCentavos: servico.precoCentavos,
        observacoes: input.observacoes?.trim() || undefined,
        origem: input.origem ?? "online",
      };

      const novoLancamento: LancamentoFinanceiro = {
        id: `fin-${Date.now()}`,
        estabelecimentoId: current.estabelecimento.id,
        agendamentoId: novo.id,
        descricao: `${servico.nome} — ${novo.clienteNome}`,
        valorCentavos: servico.precoCentavos,
        status: "pendente",
        vencimentoEm: input.date,
      };

      const logWhatsapp = prepareWhatsappNotification({
        agendamentoId: novo.id,
        clienteNome: novo.clienteNome,
        clienteTelefone: novo.clienteTelefone,
        consentimentoWhatsapp: consent,
        tipoEvento: "confirmacao",
        config: current.whatsappConfig,
        plano: current.estabelecimento.planoCodigo,
        estabelecimentoNome: current.estabelecimento.nome,
        dataHoraFormatada: `${input.date.split("-").reverse().join("/")} às ${input.hora}`,
        servicoNome: servico.nome,
      });

      writeSnapshot({
        ...current,
        clientes: updatedClientes,
        agendamentos: [...current.agendamentos, novo],
        financeiro: [...current.financeiro, novoLancamento],
        whatsappLogs: [logWhatsapp, ...current.whatsappLogs].slice(0, 50),
      });

      return novo;
    },
    [initialToday]
  );

  const remarcarAgendamento = useCallback(
    (
      id: string,
      novaData: string,
      novaHora: string,
      novoProfissionalId?: string
    ) => {
      mutate((current) => {
        const ag = current.agendamentos.find((a) => a.id === id);
        if (!ag) return current;
        const servico = current.servicos.find((s) => s.id === ag.servicoId);
        if (!servico) return current;

        const targetProfId = novoProfissionalId ?? ag.profissionalId;
        const startMin = parseTimeToMinutes(novaHora);
        const endMin = startMin + servico.duracaoMinutos;
        const endWithBufferMin = endMin + Math.max(0, servico.bufferMinutos);

        const inicioIso = buildSaoPauloIso(novaData, novaHora);
        const fimIso = buildSaoPauloIso(novaData, formatMinutesToTime(endMin));
        const fimComBufferIso = buildSaoPauloIso(
          novaData,
          formatMinutesToTime(endWithBufferMin)
        );

        if (
          hasBookingConflict({
            profissionalId: targetProfId,
            inicioIso,
            fimComBufferIso,
            agendamentos: current.agendamentos,
            bloqueios: current.bloqueios,
            excludeAgendamentoId: id,
          })
        ) {
          throw new Error("Conflito de horário detectado para a remarcação.");
        }

        return {
          ...current,
          agendamentos: current.agendamentos.map((item) =>
            item.id === id
              ? {
                  ...item,
                  profissionalId: targetProfId,
                  inicio: inicioIso,
                  fim: fimIso,
                  status: item.status === "cancelado" ? "confirmado" : item.status,
                }
              : item
          ),
        };
      });
    },
    [mutate]
  );

  const atualizarStatus = useCallback(
    (id: string, status: StatusAgendamento, motivo?: string) => {
      mutate((current) => {
        const nowIso = new Date().toISOString();
        return {
          ...current,
          agendamentos: current.agendamentos.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status,
                  canceladoEm: status === "cancelado" ? nowIso : item.canceladoEm,
                  motivoCancelamento:
                    status === "cancelado" && motivo
                      ? motivo
                      : item.motivoCancelamento,
                }
              : item
          ),
          financeiro:
            status === "cancelado"
              ? current.financeiro.map((fin) =>
                  fin.agendamentoId === id && fin.status === "pendente"
                    ? { ...fin, status: "cancelado" }
                    : fin
                )
              : current.financeiro,
        };
      });
    },
    [mutate]
  );

  const adicionarBloqueio = useCallback(
    (input: Omit<BloqueioAgenda, "id">) => {
      mutate((current) => ({
        ...current,
        bloqueios: [
          ...current.bloqueios,
          { ...input, id: `bloq-${Date.now()}` },
        ],
      }));
    },
    [mutate]
  );

  const removerBloqueio = useCallback(
    (id: string) => {
      mutate((current) => ({
        ...current,
        bloqueios: current.bloqueios.filter((b) => b.id !== id),
      }));
    },
    [mutate]
  );

  const salvarServico = useCallback(
    (input: Omit<Servico, "id" | "estabelecimentoId"> & { id?: string }) => {
      mutate((current) => {
        if (input.id) {
          return {
            ...current,
            servicos: current.servicos.map((s) =>
              s.id === input.id ? { ...s, ...input } : s
            ),
          };
        }
        const novo: Servico = {
          ...input,
          id: `serv-${Date.now()}`,
          estabelecimentoId: current.estabelecimento.id,
        };
        return { ...current, servicos: [...current.servicos, novo] };
      });
    },
    [mutate]
  );

  const alternarServicoAtivo = useCallback(
    (id: string) => {
      mutate((current) => ({
        ...current,
        servicos: current.servicos.map((s) =>
          s.id === id ? { ...s, ativo: !s.ativo } : s
        ),
      }));
    },
    [mutate]
  );

  const salvarProfissional = useCallback(
    (input: Omit<Profissional, "id" | "estabelecimentoId"> & { id?: string }) => {
      mutate((current) => {
        if (input.id) {
          const existing = current.profissionais.find((p) => p.id === input.id);
          if (
            input.ativo &&
            existing &&
            !existing.ativo &&
            !canAddActiveProfessional(
              current.estabelecimento.planoCodigo,
              current.profissionais.filter((p) => p.ativo).length
            )
          ) {
            throw new Error(
              "Limite de profissionais ativos do plano atual atingido."
            );
          }

          return {
            ...current,
            profissionais: current.profissionais.map((p) =>
              p.id === input.id ? { ...p, ...input } : p
            ),
          };
        }

        const activeCount = current.profissionais.filter((p) => p.ativo).length;
        if (
          input.ativo &&
          !canAddActiveProfessional(
            current.estabelecimento.planoCodigo,
            activeCount
          )
        ) {
          throw new Error(
            "Limite de profissionais ativos do plano atual atingido. Faça upgrade para adicionar mais."
          );
        }

        const novoId = `prof-${Date.now()}`;
        const novo: Profissional = {
          ...input,
          id: novoId,
          estabelecimentoId: current.estabelecimento.id,
        };
        const regrasPadrao: DisponibilidadeSemanal[] = ([1, 2, 3, 4, 5, 6] as const).map(
          (dia) => ({
            id: `disp-${novoId}-${dia}`,
            profissionalId: novoId,
            diaSemana: dia,
            horaInicio: "09:00",
            horaFim: dia === 6 ? "16:00" : "19:00",
            intervaloInicio: "12:00",
            intervaloFim: "13:00",
            ativo: true,
          })
        );

        return {
          ...current,
          profissionais: [...current.profissionais, novo],
          disponibilidades: [...current.disponibilidades, ...regrasPadrao],
        };
      });
    },
    [mutate]
  );

  const alternarProfissionalAtivo = useCallback(
    (id: string) => {
      mutate((current) => {
        const alvo = current.profissionais.find((p) => p.id === id);
        if (!alvo) return current;
        if (!alvo.ativo) {
          const activeCount = current.profissionais.filter((p) => p.ativo).length;
          if (
            !canAddActiveProfessional(
              current.estabelecimento.planoCodigo,
              activeCount
            )
          ) {
            throw new Error(
              "Limite de profissionais ativos do plano atual atingido."
            );
          }
        }
        return {
          ...current,
          profissionais: current.profissionais.map((p) =>
            p.id === id ? { ...p, ativo: !p.ativo } : p
          ),
        };
      });
    },
    [mutate]
  );

  const salvarDisponibilidadeProfissional = useCallback(
    (profissionalId: string, regras: DisponibilidadeSemanal[]) => {
      mutate((current) => ({
        ...current,
        disponibilidades: [
          ...current.disponibilidades.filter(
            (d) => d.profissionalId !== profissionalId
          ),
          ...regras,
        ],
      }));
    },
    [mutate]
  );

  const salvarCliente = useCallback(
    (
      input: Omit<Cliente, "id" | "estabelecimentoId" | "createdAt"> & {
        id?: string;
      }
    ) => {
      mutate((current) => {
        const nowIso = new Date().toISOString();
        if (input.id) {
          return {
            ...current,
            clientes: current.clientes.map((c) =>
              c.id === input.id ? { ...c, ...input } : c
            ),
          };
        }
        const novo: Cliente = {
          ...input,
          id: `cli-${Date.now()}`,
          estabelecimentoId: current.estabelecimento.id,
          createdAt: nowIso,
          consentimentoWhatsappEm: input.consentimentoWhatsapp
            ? nowIso
            : undefined,
        };
        return { ...current, clientes: [...current.clientes, novo] };
      });
    },
    [mutate]
  );

  const atualizarLancamento = useCallback(
    (
      id: string,
      status: StatusFinanceiro,
      formaPagamento?: LancamentoFinanceiro["formaPagamento"]
    ) => {
      mutate((current) => ({
        ...current,
        financeiro: current.financeiro.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                formaPagamento: formaPagamento ?? item.formaPagamento,
                pagoEm:
                  status === "pago" ? new Date().toISOString() : undefined,
              }
            : item
        ),
      }));
    },
    [mutate]
  );

  const adicionarLancamentoManual = useCallback(
    (input: {
      descricao: string;
      valorCentavos: number;
      vencimentoEm: string;
      status: StatusFinanceiro;
    }) => {
      mutate((current) => ({
        ...current,
        financeiro: [
          {
            id: `fin-${Date.now()}`,
            estabelecimentoId: current.estabelecimento.id,
            descricao: input.descricao.trim(),
            valorCentavos: input.valorCentavos,
            status: input.status,
            vencimentoEm: input.vencimentoEm,
            pagoEm:
              input.status === "pago" ? new Date().toISOString() : undefined,
          },
          ...current.financeiro,
        ],
      }));
    },
    [mutate]
  );

  const atualizarEstabelecimento = useCallback(
    (patch: Partial<Estabelecimento>) => {
      mutate((current) => ({
        ...current,
        estabelecimento: { ...current.estabelecimento, ...patch },
      }));
    },
    [mutate]
  );

  const atualizarHorariosEstabelecimento = useCallback(
    (horarios: HorarioEstabelecimento[]) => {
      mutate((current) => ({
        ...current,
        horariosEstabelecimento: horarios,
      }));
    },
    [mutate]
  );

  const atualizarWhatsappConfig = useCallback(
    (patch: Partial<ConfiguracaoWhatsapp>) => {
      mutate((current) => ({
        ...current,
        whatsappConfig: { ...current.whatsappConfig, ...patch },
      }));
    },
    [mutate]
  );

  const resetarDemo = useCallback(() => {
    cachedRaw = null;
    cachedParsed = null;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro
    }
    listeners.forEach((l) => l());
  }, []);

  return (
    <AgendamentoContext.Provider
      value={{
        today: initialToday,
        ...state,
        criarAgendamento,
        remarcarAgendamento,
        atualizarStatus,
        adicionarBloqueio,
        removerBloqueio,
        salvarServico,
        alternarServicoAtivo,
        salvarProfissional,
        alternarProfissionalAtivo,
        salvarDisponibilidadeProfissional,
        salvarCliente,
        atualizarLancamento,
        adicionarLancamentoManual,
        atualizarEstabelecimento,
        atualizarHorariosEstabelecimento,
        atualizarWhatsappConfig,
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
