"use client";

import { useMemo, useState, type FormEvent } from "react";
import { MessageSquare, Plus, Search, Users } from "lucide-react";
import {
  formatCurrencyBRL,
  formatHourFromIso,
  getDateStringFromIso,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { STATUS_LABELS } from "@/modules/agendamento/types";

export default function ClientesPage() {
  const { clientes, agendamentos, servicos, salvarCliente } =
    useAgendamentoStore();

  const [busca, setBusca] = useState("");
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [consentimento, setConsentimento] = useState(true);

  const clientesEnriquecidos = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return clientes
      .map((cli) => {
        const phoneNorm = cli.telefone.replace(/\D/g, "");
        const historico = agendamentos
          .filter(
            (ag) =>
              ag.clienteId === cli.id ||
              ag.clienteTelefone.replace(/\D/g, "") === phoneNorm
          )
          .sort((a, b) => Date.parse(b.inicio) - Date.parse(a.inicio));

        const ultimaVisita = historico[0]?.inicio;
        return {
          ...cli,
          quantidadeAgendamentos: historico.length,
          ultimaVisita,
          historico,
        };
      })
      .filter(
        (c) =>
          !q ||
          c.nome.toLowerCase().includes(q) ||
          c.telefone.toLowerCase().includes(q)
      );
  }, [clientes, agendamentos, busca]);

  const clienteAtivo =
    clientesEnriquecidos.find((c) => c.id === selecionadoId) ??
    clientesEnriquecidos[0] ??
    null;

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    salvarCliente({
      nome,
      telefone,
      email: email.trim() || undefined,
      observacoes: observacoes.trim() || undefined,
      consentimentoWhatsapp: consentimento,
    });
    setNome("");
    setTelefone("");
    setEmail("");
    setObservacoes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Clientes
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Cadastro de clientes, histórico de visitas, observações e
            consentimento WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Novo cliente</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-5"
        >
          <h2 className="text-sm font-bold text-zinc-950">Cadastrar cliente</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Nome completo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="tel"
              required
              placeholder="Telefone / WhatsApp"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              placeholder="E-mail (opcional)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="Observações (preferências, alergias, etc.)"
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-xs text-zinc-700">
            <input
              type="checkbox"
              checked={consentimento}
              onChange={(e) => setConsentimento(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 text-blue-600"
            />
            <span>Cliente autorizou notificações via WhatsApp</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Salvar cliente
            </button>
          </div>
        </form>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome ou WhatsApp..."
          className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 pr-4 pl-10 text-sm focus:border-blue-600 focus:outline-none"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-2.5 lg:col-span-2">
          {clientesEnriquecidos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
              <Users className="mx-auto h-7 w-7 text-zinc-400" />
              <p className="mt-2 text-sm text-zinc-500">
                Nenhum cliente encontrado.
              </p>
            </div>
          ) : (
            clientesEnriquecidos.map((cli) => {
              const active = clienteAtivo?.id === cli.id;
              return (
                <button
                  key={cli.id}
                  type="button"
                  onClick={() => setSelecionadoId(cli.id)}
                  className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-blue-600 bg-blue-50/40"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-zinc-950">
                        {cli.nome}
                      </p>
                      {cli.consentimentoWhatsapp && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                          <MessageSquare className="h-2.5 w-2.5" />
                          WhatsApp OK
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-600">
                      {cli.telefone}
                      {cli.email ? ` • ${cli.email}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-zinc-950">
                      {cli.quantidadeAgendamentos} agend.
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {cli.ultimaVisita
                        ? `Última: ${getDateStringFromIso(cli.ultimaVisita).split("-").reverse().join("/")}`
                        : "Sem visitas"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5">
          {clienteAtivo ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-zinc-950">
                  {clienteAtivo.nome}
                </h2>
                <p className="text-xs text-zinc-500">{clienteAtivo.telefone}</p>
                {clienteAtivo.observacoes && (
                  <p className="mt-2 rounded-xl bg-zinc-50 p-3 text-xs text-zinc-700">
                    {clienteAtivo.observacoes}
                  </p>
                )}
              </div>

              <div className="border-t border-zinc-100 pt-3">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
                  Histórico de atendimentos
                </h3>
                {clienteAtivo.historico.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    Nenhum atendimento registrado.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {clienteAtivo.historico.map((ag) => {
                      const serv = servicos.find((s) => s.id === ag.servicoId);
                      return (
                        <div
                          key={ag.id}
                          className="rounded-xl border border-zinc-100 bg-zinc-50 p-2.5 text-xs"
                        >
                          <div className="flex justify-between font-semibold text-zinc-900">
                            <span>{serv?.nome ?? "Serviço"}</span>
                            <span>{formatCurrencyBRL(ag.valorCentavos)}</span>
                          </div>
                          <p className="mt-0.5 text-zinc-500">
                            {getDateStringFromIso(ag.inicio)
                              .split("-")
                              .reverse()
                              .join("/")}{" "}
                            às {formatHourFromIso(ag.inicio)} •{" "}
                            {STATUS_LABELS[ag.status]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Selecione um cliente para visualizar detalhes.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
