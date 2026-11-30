"use client";

import { useState, type FormEvent } from "react";
import { Check, MessageSquare, Settings } from "lucide-react";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { DIAS_SEMANA_LABELS } from "@/modules/agendamento/types";
import {
  PLANS_CATALOG,
  evaluateQuota,
  type PlanoCodigo,
} from "@/modules/assinaturas/plans";

export default function ConfiguracoesPage() {
  const {
    estabelecimento,
    horariosEstabelecimento,
    whatsappConfig,
    whatsappLogs,
    atualizarEstabelecimento,
    atualizarHorariosEstabelecimento,
    atualizarWhatsappConfig,
  } = useAgendamentoStore();

  const [nome, setNome] = useState(estabelecimento.nome);
  const [slug, setSlug] = useState(estabelecimento.slug);
  const [telefone, setTelefone] = useState(estabelecimento.telefone);
  const [endereco, setEndereco] = useState(estabelecimento.endereco);
  const [corPrimaria, setCorPrimaria] = useState(estabelecimento.corPrimaria);
  const [logoUrl, setLogoUrl] = useState(estabelecimento.logoUrl ?? "");
  const [capaUrl, setCapaUrl] = useState(estabelecimento.capaUrl ?? "");
  const [antecedencia, setAntecedencia] = useState(
    String(estabelecimento.antecedenciaMinimaMinutos)
  );
  const [janelaDias, setJanelaDias] = useState(
    String(estabelecimento.janelaMaximaDias)
  );
  const [politica, setPolitica] = useState(
    estabelecimento.politicaCancelamento
  );
  const [confirmacaoAuto, setConfirmacaoAuto] = useState(
    estabelecimento.confirmacaoAutomatica
  );
  const [salvo, setSalvo] = useState(false);

  const plano = PLANS_CATALOG[estabelecimento.planoCodigo];
  const quotaWhatsapp = evaluateQuota(
    whatsappConfig.mensagensUsadasMes,
    plano.limiteMensagensMes
  );

  const handleSalvar = (e: FormEvent) => {
    e.preventDefault();
    atualizarEstabelecimento({
      nome,
      slug,
      telefone,
      endereco,
      corPrimaria,
      logoUrl: logoUrl.trim() || undefined,
      capaUrl: capaUrl.trim() || undefined,
      antecedenciaMinimaMinutos: Number(antecedencia) || 0,
      janelaMaximaDias: Number(janelaDias) || 60,
      politicaCancelamento: politica,
      confirmacaoAutomatica: confirmacaoAuto,
    });
    setSalvo(true);
    setTimeout(() => setSalvo(false), 3000);
  };

  const toggleDiaEmpresa = (diaSemana: number) => {
    atualizarHorariosEstabelecimento(
      horariosEstabelecimento.map((h) =>
        h.diaSemana === diaSemana ? { ...h, aberto: !h.aberto } : h
      )
    );
  };

  const atualizarHoraEmpresa = (
    diaSemana: number,
    campo: "horaAbertura" | "horaFechamento",
    valor: string
  ) => {
    atualizarHorariosEstabelecimento(
      horariosEstabelecimento.map((h) =>
        h.diaSemana === diaSemana ? { ...h, [campo]: valor } : h
      )
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Personalização pública, regras de agendamento, funcionamento, WhatsApp
          Cloud API e plano.
        </p>
      </div>

      <form
        onSubmit={handleSalvar}
        className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-950">
            <Settings className="h-4 w-4 text-blue-600" />
            Dados da empresa e página pública
          </h2>
          {salvo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Check className="h-3.5 w-3.5" />
              Alterações salvas
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Nome da empresa
            </label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Slug público (agende.vaztech.com.br/{slug})
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Telefone / WhatsApp
            </label>
            <input
              type="text"
              required
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Endereço
            </label>
            <input
              type="text"
              required
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              URL do logotipo (opcional)
            </label>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              URL da foto de capa (opcional)
            </label>
            <input
              type="url"
              value={capaUrl}
              onChange={(e) => setCapaUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Cor personalizada
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-zinc-300 px-3 py-1.5">
              <input
                type="color"
                value={corPrimaria}
                onChange={(e) => setCorPrimaria(e.target.value)}
                className="h-7 w-10 cursor-pointer border-0 bg-transparent"
              />
              <span className="font-mono text-xs text-zinc-700">
                {corPrimaria}
              </span>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Antecedência mínima (min)
            </label>
            <input
              type="number"
              min={0}
              max={10080}
              value={antecedencia}
              onChange={(e) => setAntecedencia(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Tempo máximo para agendar (dias)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={janelaDias}
              onChange={(e) => setJanelaDias(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-zinc-700">
            Política de cancelamento
          </label>
          <textarea
            rows={2}
            value={politica}
            onChange={(e) => setPolitica(e.target.value)}
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
          <input
            type="checkbox"
            checked={confirmacaoAuto}
            onChange={(e) => setConfirmacaoAuto(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-300 text-blue-600"
          />
          <span>
            Confirmar agendamentos online automaticamente (desmarque para
            aprovação manual)
          </span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Salvar configurações
          </button>
        </div>
      </form>

      {/* Horários de funcionamento da empresa */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="mb-4 text-base font-bold text-zinc-950">
          Horários de funcionamento da empresa
        </h2>
        <div className="space-y-2.5">
          {horariosEstabelecimento.map((h) => (
            <div
              key={h.diaSemana}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-2.5 text-sm"
            >
              <label className="flex items-center gap-2 font-medium text-zinc-900">
                <input
                  type="checkbox"
                  checked={h.aberto}
                  onChange={() => toggleDiaEmpresa(h.diaSemana)}
                />
                <span className="w-32">{DIAS_SEMANA_LABELS[h.diaSemana]}</span>
              </label>

              {h.aberto ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={h.horaAbertura}
                    onChange={(e) =>
                      atualizarHoraEmpresa(
                        h.diaSemana,
                        "horaAbertura",
                        e.target.value
                      )
                    }
                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs"
                  />
                  <span className="text-xs text-zinc-500">até</span>
                  <input
                    type="time"
                    value={h.horaFechamento}
                    onChange={(e) =>
                      atualizarHoraEmpresa(
                        h.diaSemana,
                        "horaFechamento",
                        e.target.value
                      )
                    }
                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs"
                  />
                </div>
              ) : (
                <span className="text-xs font-medium text-zinc-400">
                  Fechado
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* WhatsApp Cloud API (Preparo) e Plano */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-950">
            <MessageSquare className="h-4 w-4 text-blue-600" />
            Notificações WhatsApp Cloud API (Preparo)
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Integração oficial Meta em modo estrutural — nenhum envio pago é
            ativado sem autorização. Consumo do mês:{" "}
            <strong>
              {quotaWhatsapp.used} / {quotaWhatsapp.limit}
            </strong>{" "}
            ({quotaWhatsapp.percent}%).
          </p>

          <div className="mt-4 space-y-2 text-xs text-zinc-700">
            {[
              ["enviarConfirmacao", "Confirmação de agendamento"],
              ["enviarLembrete24h", "Lembrete 24 horas antes"],
              ["enviarCancelamento", "Aviso de cancelamento"],
              ["enviarRemarcacao", "Aviso de remarcação"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(
                    whatsappConfig[key as keyof typeof whatsappConfig]
                  )}
                  onChange={(e) =>
                    atualizarWhatsappConfig({ [key]: e.target.checked })
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {whatsappLogs.length > 0 && (
            <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3">
              <p className="text-[11px] font-bold uppercase text-zinc-500">
                Últimos registros preparados
              </p>
              {whatsappLogs.slice(0, 3).map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg bg-zinc-50 px-3 py-2 text-[11px] text-zinc-700"
                >
                  <strong>{log.destinatarioNome}</strong> ({log.status}):{" "}
                  {log.detalhe}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="text-base font-bold text-zinc-950">
            Plano atual: {plano.nome}
          </h2>
          <p className="mt-1 text-xs text-zinc-500">{plano.subtitulo}</p>

          <ul className="mt-4 space-y-1.5 text-xs text-zinc-700">
            {plano.destaques.map((d) => (
              <li key={d}>• {d}</li>
            ))}
          </ul>

          <div className="mt-5 border-t border-zinc-100 pt-4">
            <p className="mb-2 text-[11px] font-semibold text-zinc-500">
              Simular plano no modo demonstração (no banco real, planos são
              alterados via assinatura/admin):
            </p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PLANS_CATALOG) as PlanoCodigo[]).map((cod) => (
                <button
                  key={cod}
                  type="button"
                  onClick={() =>
                    atualizarEstabelecimento({ planoCodigo: cod })
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    estabelecimento.planoCodigo === cod
                      ? "bg-blue-600 text-white"
                      : "border border-zinc-300 text-zinc-700"
                  }`}
                >
                  {PLANS_CATALOG[cod].nome}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
