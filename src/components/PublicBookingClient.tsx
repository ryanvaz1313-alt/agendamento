"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Scissors,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { reservarPublicoAction } from "@/app/actions/agendamentos";
import { VazLogo } from "@/components/brand/VazLogo";
import {
  addDaysToDateString,
  formatCurrencyBRL,
  formatDuration,
  generateAvailableSlots,
  generateFirstAvailableSlots,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";

export function PublicBookingClient({ slug }: { slug: string }) {
  const {
    today,
    estabelecimento,
    horariosEstabelecimento,
    servicos,
    profissionais,
    disponibilidades,
    bloqueios,
    agendamentos,
    criarAgendamento,
  } = useAgendamentoStore();

  const empresaCorresponde =
    estabelecimento.slug.toLowerCase() === slug.toLowerCase();

  const servicosAtivos = useMemo(
    () => servicos.filter((s) => s.ativo),
    [servicos]
  );

  const [servicoId, setServicoId] = useState<string>(
    servicosAtivos[0]?.id ?? ""
  );
  // "primeiro" significa "Primeiro disponível"
  const [profissionalEscolha, setProfissionalEscolha] =
    useState<string>("primeiro");
  const [dataSelecionada, setDataSelecionada] = useState<string>(today);
  const [horaSelecionada, setHoraSelecionada] = useState<string>("");
  const [profissionalResolvidoId, setProfissionalResolvidoId] =
    useState<string>("");
  const [clienteNome, setClienteNome] = useState<string>("");
  const [clienteTelefone, setClienteTelefone] = useState<string>("");
  const [observacoes, setObservacoes] = useState<string>("");
  const [consentimentoWhatsapp, setConsentimentoWhatsapp] =
    useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<{
    id: string;
    servico: string;
    profissional: string;
    data: string;
    hora: string;
    status: string;
  } | null>(null);

  const servicoAtual = servicosAtivos.find((s) => s.id === servicoId) ?? null;

  const profissionaisHabilitados = useMemo(
    () =>
      profissionais.filter(
        (p) => p.ativo && p.servicoIds.includes(servicoId)
      ),
    [profissionais, servicoId]
  );

  const maxDate = addDaysToDateString(
    today,
    estabelecimento.janelaMaximaDias
  );

  const slotsDisponiveis = useMemo(() => {
    if (!servicoAtual || !dataSelecionada) return [];

    if (profissionalEscolha === "primeiro") {
      return generateFirstAvailableSlots({
        date: dataSelecionada,
        profissionais: profissionaisHabilitados,
        servico: servicoAtual,
        disponibilidades,
        horariosEstabelecimento,
        agendamentos,
        bloqueios,
        stepMinutes: estabelecimento.intervaloGradeMinutos,
        antecedenciaMinimaMinutos: estabelecimento.antecedenciaMinimaMinutos,
        janelaMaximaDias: estabelecimento.janelaMaximaDias,
      });
    }

    return generateAvailableSlots({
      date: dataSelecionada,
      profissionalId: profissionalEscolha,
      servico: servicoAtual,
      disponibilidades,
      horariosEstabelecimento,
      agendamentos,
      bloqueios,
      stepMinutes: estabelecimento.intervaloGradeMinutos,
      antecedenciaMinimaMinutos: estabelecimento.antecedenciaMinimaMinutos,
      janelaMaximaDias: estabelecimento.janelaMaximaDias,
    });
  }, [
    servicoAtual,
    dataSelecionada,
    profissionalEscolha,
    profissionaisHabilitados,
    disponibilidades,
    horariosEstabelecimento,
    agendamentos,
    bloqueios,
    estabelecimento.intervaloGradeMinutos,
    estabelecimento.antecedenciaMinimaMinutos,
    estabelecimento.janelaMaximaDias,
  ]);

  if (!empresaCorresponde) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="mb-4 flex justify-center">
            <VazLogo />
          </div>
          <h1 className="text-xl font-bold text-zinc-950">
            Empresa não encontrada
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            O link <code className="rounded bg-zinc-100 px-1.5 py-0.5">/{slug}</code>{" "}
            não corresponde a uma agenda ativa no modo local.
          </p>
          <Link
            href={`/agendar/${estabelecimento.slug}`}
            className="mt-6 inline-flex items-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Abrir agenda de demonstração ({estabelecimento.slug})
          </Link>
        </div>
      </div>
    );
  }

  const brandColor = estabelecimento.corPrimaria || "#2563EB";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);

    if (!servicoAtual || !horaSelecionada || !profissionalResolvidoId) {
      setErro("Selecione serviço, data e um horário disponível.");
      return;
    }

    if (!consentimentoWhatsapp) {
      setErro("Aceite a política de comunicação para confirmar o agendamento.");
      return;
    }

    setSubmitting(true);
    try {
      const serverRes = await reservarPublicoAction({
        slug,
        servicoId: servicoAtual.id,
        profissionalId: profissionalResolvidoId,
        date: dataSelecionada,
        hora: horaSelecionada,
        clienteNome,
        clienteTelefone,
        observacoes,
        consentimentoWhatsapp: true,
      });

      if (!serverRes.ok) {
        setErro(serverRes.error ?? "Não foi possível confirmar o horário.");
        return;
      }

      const criado = criarAgendamento({
        profissionalId: profissionalResolvidoId,
        servicoId: servicoAtual.id,
        date: dataSelecionada,
        hora: horaSelecionada,
        clienteNome,
        clienteTelefone,
        observacoes,
        consentimentoWhatsapp: true,
        origem: "online",
      });

      const profNome =
        profissionais.find((p) => p.id === profissionalResolvidoId)?.nome ??
        "Profissional";

      setConfirmacao({
        id: serverRes.data?.agendamentoId ?? criado.id,
        servico: servicoAtual.nome,
        profissional: profNome,
        data: dataSelecionada,
        hora: horaSelecionada,
        status: serverRes.data?.status ?? criado.status,
      });

      setHoraSelecionada("");
      setProfissionalResolvidoId("");
      setClienteNome("");
      setClienteTelefone("");
      setObservacoes("");
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao reservar horário."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 pb-16">
      <header className="border-b border-zinc-200 bg-white">
        {estabelecimento.capaUrl ? (
          <div
            className="h-28 w-full bg-zinc-900 bg-cover bg-center sm:h-36"
            style={{ backgroundImage: `url(${estabelecimento.capaUrl})` }}
          />
        ) : (
          <div
            className="h-2 w-full"
            style={{ backgroundColor: brandColor }}
          />
        )}

        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3.5">
            {estabelecimento.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={estabelecimento.logoUrl}
                alt={estabelecimento.nome}
                className="h-12 w-12 rounded-xl border border-zinc-200 object-cover"
              />
            ) : (
              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >
                {estabelecimento.nome.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-950 sm:text-xl">
                {estabelecimento.nome}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {estabelecimento.endereco}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {estabelecimento.telefone}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <VazLogo href="/" compact />
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-5xl px-4 sm:px-6">
        {confirmacao ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: brandColor }}
            >
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-zinc-950">
              Agendamento{" "}
              {confirmacao.status === "pendente" ? "solicitado" : "confirmado"}!
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Código de referência:{" "}
              <span className="font-mono text-xs font-semibold text-zinc-900">
                {confirmacao.id}
              </span>
            </p>

            <div className="mt-6 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-left text-sm text-zinc-700">
              <p>
                <strong>Serviço:</strong> {confirmacao.servico}
              </p>
              <p>
                <strong>Profissional:</strong> {confirmacao.profissional}
              </p>
              <p>
                <strong>Data e hora:</strong>{" "}
                {confirmacao.data.split("-").reverse().join("/")} às{" "}
                {confirmacao.hora}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmacao(null)}
                className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
                style={{ backgroundColor: brandColor }}
              >
                Fazer outro agendamento
              </button>
              <Link
                href="/agenda"
                className="rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                Ver na agenda do painel
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-950">
                  <Scissors className="h-4 w-4 text-blue-600" />
                  1. Selecione o serviço
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {servicosAtivos.map((serv) => {
                    const selected = serv.id === servicoId;
                    return (
                      <button
                        key={serv.id}
                        type="button"
                        onClick={() => {
                          setServicoId(serv.id);
                          setHoraSelecionada("");
                          setProfissionalResolvidoId("");
                        }}
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                            : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-zinc-950">
                            {serv.nome}
                          </span>
                          <span className="text-sm font-bold text-blue-600">
                            {formatCurrencyBRL(serv.precoCentavos)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-zinc-500">
                          {serv.descricao}
                        </p>
                        <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(serv.duracaoMinutos)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-950">
                  <User className="h-4 w-4 text-blue-600" />
                  2. Escolha o profissional
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProfissionalEscolha("primeiro");
                      setHoraSelecionada("");
                      setProfissionalResolvidoId("");
                    }}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      profissionalEscolha === "primeiro"
                        ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                        : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-semibold text-zinc-950">
                        Primeiro disponível
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      Mostra todos os horários livres da equipe
                    </p>
                  </button>

                  {profissionaisHabilitados.map((prof) => {
                    const selected = profissionalEscolha === prof.id;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => {
                          setProfissionalEscolha(prof.id);
                          setHoraSelecionada("");
                          setProfissionalResolvidoId("");
                        }}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          selected
                            ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                            : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: prof.corAgenda }}
                          >
                            {prof.nome.slice(0, 1)}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-zinc-950">
                              {prof.nome}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {prof.especialidade}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                    <Calendar className="h-4 w-4 text-blue-600" />
                    3. Data e horários disponíveis
                  </h2>
                  <input
                    type="date"
                    value={dataSelecionada}
                    min={today}
                    max={maxDate}
                    onChange={(e) => {
                      setDataSelecionada(e.target.value);
                      setHoraSelecionada("");
                      setProfissionalResolvidoId("");
                    }}
                    className="rounded-xl border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {slotsDisponiveis.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-500">
                    Nenhum horário disponível nesta data. Escolha outro dia ou
                    profissional.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {slotsDisponiveis.map((slot) => {
                      const selected = slot.hora === horaSelecionada;
                      return (
                        <button
                          key={slot.hora}
                          type="button"
                          onClick={() => {
                            setHoraSelecionada(slot.hora);
                            setProfissionalResolvidoId(
                              slot.profissionalId ??
                                (profissionalEscolha !== "primeiro"
                                  ? profissionalEscolha
                                  : profissionaisHabilitados[0]?.id ?? "")
                            );
                          }}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-blue-600 hover:bg-blue-50"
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

            <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5">
              <h2 className="text-base font-semibold text-zinc-950">
                4. Confirmar reserva
              </h2>

              <div className="mt-4 space-y-2 rounded-xl bg-zinc-50 p-3.5 text-xs text-zinc-700">
                <p>
                  <strong>Serviço:</strong> {servicoAtual?.nome ?? "—"}
                </p>
                <p>
                  <strong>Profissional:</strong>{" "}
                  {profissionais.find((p) => p.id === profissionalResolvidoId)
                    ?.nome ??
                    (profissionalEscolha === "primeiro"
                      ? "Primeiro disponível"
                      : profissionais.find((p) => p.id === profissionalEscolha)
                          ?.nome ?? "—")}
                </p>
                <p>
                  <strong>Data:</strong>{" "}
                  {dataSelecionada.split("-").reverse().join("/")}
                </p>
                <p>
                  <strong>Horário:</strong>{" "}
                  {horaSelecionada || "Não selecionado"}
                </p>
                <p className="pt-1 text-sm font-bold text-zinc-950">
                  Valor:{" "}
                  {servicoAtual
                    ? formatCurrencyBRL(servicoAtual.precoCentavos)
                    : "R$ 0,00"}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="pub-nome"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Seu nome
                  </label>
                  <input
                    id="pub-nome"
                    type="text"
                    required
                    value={clienteNome}
                    onChange={(e) => setClienteNome(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pub-tel"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    WhatsApp
                  </label>
                  <input
                    id="pub-tel"
                    type="tel"
                    required
                    value={clienteTelefone}
                    onChange={(e) => setClienteTelefone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pub-obs"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Observação (opcional)
                  </label>
                  <textarea
                    id="pub-obs"
                    rows={2}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Algum detalhe importante?"
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <label className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700">
                  <input
                    type="checkbox"
                    checked={consentimentoWhatsapp}
                    onChange={(e) => setConsentimentoWhatsapp(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span>
                    Aceito receber confirmação e lembretes deste agendamento via
                    WhatsApp conforme a política de comunicação.
                  </span>
                </label>

                <p className="flex items-start gap-1.5 text-[11px] text-zinc-500">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                  <span>{estabelecimento.politicaCancelamento}</span>
                </p>

                {erro && (
                  <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                    {erro}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
                  style={{ backgroundColor: brandColor }}
                >
                  {submitting ? "Confirmando..." : "Confirmar agendamento"}
                </button>
              </form>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
