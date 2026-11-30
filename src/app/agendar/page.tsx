"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Scissors,
  User,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatDuration,
  generateAvailableSlots,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";

export default function AgendarPage() {
  const {
    today,
    estabelecimento,
    servicos,
    profissionais,
    disponibilidades,
    bloqueios,
    agendamentos,
    criarAgendamento,
  } = useAgendamentoStore();

  const servicosAtivos = useMemo(
    () => servicos.filter((s) => s.ativo),
    [servicos]
  );

  const [servicoId, setServicoId] = useState<string>(
    servicosAtivos[0]?.id ?? ""
  );
  const profissionaisDisponiveis = useMemo(
    () =>
      profissionais.filter(
        (p) => p.ativo && p.servicoIds.includes(servicoId)
      ),
    [profissionais, servicoId]
  );

  const [profissionalId, setProfissionalId] = useState<string>(
    profissionaisDisponiveis[0]?.id ?? ""
  );
  const [dataSelecionada, setDataSelecionada] = useState<string>(today);
  const [horaSelecionada, setHoraSelecionada] = useState<string>("");
  const [clienteNome, setClienteNome] = useState<string>("");
  const [clienteTelefone, setClienteTelefone] = useState<string>("");
  const [observacoes, setObservacoes] = useState<string>("");
  const [confirmadoId, setConfirmadoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const servicoAtual = servicosAtivos.find((s) => s.id === servicoId) ?? null;

  const profissionalEfetivoId = profissionaisDisponiveis.some(
    (p) => p.id === profissionalId
  )
    ? profissionalId
    : (profissionaisDisponiveis[0]?.id ?? "");

  const profissionalAtual =
    profissionaisDisponiveis.find((p) => p.id === profissionalEfetivoId) ??
    null;

  const slotsDisponiveis = useMemo(() => {
    if (!servicoAtual || !profissionalEfetivoId || !dataSelecionada) {
      return [];
    }
    return generateAvailableSlots({
      date: dataSelecionada,
      profissionalId: profissionalEfetivoId,
      servico: servicoAtual,
      disponibilidades,
      agendamentos,
      bloqueios,
      stepMinutes: estabelecimento.intervaloGradeMinutos,
    });
  }, [
    servicoAtual,
    profissionalEfetivoId,
    dataSelecionada,
    disponibilidades,
    agendamentos,
    bloqueios,
    estabelecimento.intervaloGradeMinutos,
  ]);

  const handleSelectServico = (id: string) => {
    setServicoId(id);
    setHoraSelecionada("");
    setConfirmadoId(null);
    const compativeis = profissionais.filter(
      (p) => p.ativo && p.servicoIds.includes(id)
    );
    if (!compativeis.some((p) => p.id === profissionalId)) {
      setProfissionalId(compativeis[0]?.id ?? "");
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErro(null);

    if (!servicoAtual || !profissionalEfetivoId) {
      setErro("Selecione um serviço e um profissional.");
      return;
    }

    if (!horaSelecionada) {
      setErro("Escolha um horário disponível antes de confirmar.");
      return;
    }

    if (clienteNome.trim().length < 2 || clienteTelefone.trim().length < 8) {
      setErro("Informe seu nome e telefone para confirmar o agendamento.");
      return;
    }

    const criado = criarAgendamento({
      profissionalId: profissionalEfetivoId,
      servicoId: servicoAtual.id,
      date: dataSelecionada,
      hora: horaSelecionada,
      clienteNome,
      clienteTelefone,
      observacoes,
      origem: "online",
    });

    setConfirmadoId(criado.id);
    setHoraSelecionada("");
    setClienteNome("");
    setClienteTelefone("");
    setObservacoes("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Agendar horário online
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Escolha o serviço, o profissional e um horário livre em{" "}
          <strong>{estabelecimento.nome}</strong>.
        </p>
      </div>

      {confirmadoId && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="text-sm font-semibold">
                Agendamento confirmado com sucesso!
              </p>
              <p className="text-xs text-emerald-800">
                O horário já foi bloqueado na grade e aparece na Agenda do Dia.
              </p>
            </div>
          </div>
          <Link
            href="/agenda"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Ver na agenda
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-900">
              <Scissors className="h-4 w-4 text-teal-700" />
              1. Escolha o serviço
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {servicosAtivos.map((serv) => {
                const selected = serv.id === servicoId;
                return (
                  <button
                    key={serv.id}
                    type="button"
                    onClick={() => handleSelectServico(serv.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-700"
                        : "border-stone-200 hover:border-stone-300 hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-stone-900">
                        {serv.nome}
                      </span>
                      <span className="text-sm font-bold text-teal-800">
                        {formatCurrencyBRL(serv.precoCentavos)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {serv.descricao}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-stone-600">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(serv.duracaoMinutos)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-900">
              <User className="h-4 w-4 text-teal-700" />
              2. Escolha o profissional
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {profissionaisDisponiveis.map((prof) => {
                const selected = prof.id === profissionalEfetivoId;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => {
                      setProfissionalId(prof.id);
                      setHoraSelecionada("");
                    }}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-700"
                        : "border-stone-200 hover:border-stone-300 hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: prof.corAgenda }}
                      />
                      <span className="text-sm font-semibold text-stone-900">
                        {prof.nome}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {prof.especialidade}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                <Calendar className="h-4 w-4 text-teal-700" />
                3. Data e horários disponíveis
              </h2>
              <input
                type="date"
                value={dataSelecionada}
                min={today}
                onChange={(e) => {
                  setDataSelecionada(e.target.value);
                  setHoraSelecionada("");
                }}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-800 focus:border-teal-700 focus:outline-none"
              />
            </div>

            {slotsDisponiveis.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-200 p-5 text-center text-sm text-stone-500">
                Nenhum horário disponível para esta data (sem expediente ou
                agenda lotada). Experimente outra data ou profissional.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {slotsDisponiveis.map((slot) => {
                  const selected = slot.hora === horaSelecionada;
                  return (
                    <button
                      key={slot.hora}
                      type="button"
                      onClick={() => setHoraSelecionada(slot.hora)}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        selected
                          ? "border-teal-700 bg-teal-700 text-white"
                          : "border-stone-200 bg-stone-50 text-stone-800 hover:border-teal-600 hover:bg-teal-50"
                      }`}
                    >
                      {slot.hora}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-base font-semibold text-stone-900">
            4. Seus dados e confirmação
          </h2>

          <div className="mt-4 space-y-2 rounded-xl bg-stone-50 p-3.5 text-xs text-stone-700">
            <p>
              <strong>Serviço:</strong> {servicoAtual?.nome ?? "—"}
            </p>
            <p>
              <strong>Profissional:</strong> {profissionalAtual?.nome ?? "—"}
            </p>
            <p>
              <strong>Data:</strong>{" "}
              {dataSelecionada
                ? dataSelecionada.split("-").reverse().join("/")
                : "—"}
            </p>
            <p>
              <strong>Horário:</strong> {horaSelecionada || "Não selecionado"}
            </p>
            <p className="pt-1 text-sm font-bold text-teal-800">
              Total:{" "}
              {servicoAtual
                ? formatCurrencyBRL(servicoAtual.precoCentavos)
                : "R$ 0,00"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="clienteNome"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Nome completo
              </label>
              <input
                id="clienteNome"
                type="text"
                required
                value={clienteNome}
                onChange={(e) => setClienteNome(e.target.value)}
                placeholder="Ex.: Maria Clara"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="clienteTelefone"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                WhatsApp / Telefone
              </label>
              <input
                id="clienteTelefone"
                type="tel"
                required
                value={clienteTelefone}
                onChange={(e) => setClienteTelefone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="observacoes"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Observações (opcional)
              </label>
              <textarea
                id="observacoes"
                rows={2}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Alguma preferência para o atendimento?"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            {erro && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {erro}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Confirmar agendamento
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
