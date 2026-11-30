"use client";

import { useState, type FormEvent } from "react";
import { Clock, Plus, Scissors } from "lucide-react";
import { formatCurrencyBRL, formatDuration } from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";

export default function ServicosDashboardPage() {
  const {
    servicos,
    profissionais,
    salvarServico,
    alternarServicoAtivo,
  } = useAgendamentoStore();

  const [showForm, setShowForm] = useState(false);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [duracao, setDuracao] = useState("30");
  const [buffer, setBuffer] = useState("0");
  const [precoReais, setPrecoReais] = useState("60");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const precoCentavos = Math.max(
      0,
      Math.round(Number(precoReais.replace(",", ".")) * 100) || 0
    );
    salvarServico({
      nome,
      descricao,
      duracaoMinutos: Number(duracao) || 30,
      bufferMinutos: Number(buffer) || 0,
      precoCentavos,
      ativo: true,
    });
    setNome("");
    setDescricao("");
    setDuracao("30");
    setBuffer("0");
    setPrecoReais("60");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Serviços
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Defina preços, duração, intervalo adicional e status de cada
            serviço.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Novo serviço</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-5"
        >
          <h2 className="text-sm font-bold text-zinc-950">Cadastrar serviço</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Nome do serviço"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              min={5}
              max={480}
              placeholder="Duração (min)"
              value={duracao}
              onChange={(e) => setDuracao(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              max={120}
              placeholder="Intervalo adicional (min)"
              value={buffer}
              onChange={(e) => setBuffer(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Preço (R$)"
              value={precoReais}
              onChange={(e) => setPrecoReais(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="Descrição breve"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          />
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
              Salvar serviço
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {servicos.map((serv) => {
          const habilitados = profissionais.filter((p) =>
            p.servicoIds.includes(serv.id)
          );
          return (
            <article
              key={serv.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 ${
                serv.ativo ? "border-zinc-200" : "border-zinc-200 opacity-65"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scissors className="h-4 w-4 text-blue-600" />
                    <h2 className="text-base font-bold text-zinc-950">
                      {serv.nome}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => alternarServicoAtivo(serv.id)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      serv.ativo
                        ? "bg-blue-50 text-blue-700"
                        : "bg-zinc-200 text-zinc-600"
                    }`}
                  >
                    {serv.ativo ? "Ativo" : "Inativo"}
                  </button>
                </div>

                <p className="mt-2 text-sm text-zinc-600">{serv.descricao}</p>
              </div>

              <div className="mt-4 space-y-2 border-t border-zinc-100 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
                    <Clock className="h-3.5 w-3.5 text-blue-600" />
                    {formatDuration(serv.duracaoMinutos)}
                    {serv.bufferMinutos > 0
                      ? ` (+${serv.bufferMinutos} min intervalo)`
                      : ""}
                  </span>
                  <span className="text-sm font-bold text-zinc-950">
                    {formatCurrencyBRL(serv.precoCentavos)}
                  </span>
                </div>
                <p className="text-zinc-500">
                  Habilitados:{" "}
                  {habilitados.map((p) => p.nome).join(", ") || "Nenhum"}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
