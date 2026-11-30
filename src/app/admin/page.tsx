import Link from "next/link";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { VazLogo } from "@/components/brand/VazLogo";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { PLANS_CATALOG } from "@/modules/assinaturas/plans";

export default async function AdminPlataformaPage() {
  const adminCheck = await requirePlatformAdmin();

  if (!adminCheck.authorized) {
    return (
      <div className="min-h-screen bg-zinc-950 px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl space-y-8">
          <div className="flex items-center justify-between">
            <VazLogo href="/" inverted />
            <Link
              href="/dashboard"
              className="rounded-xl border border-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-900"
            >
              Voltar ao painel
            </Link>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
            <div className="flex items-center gap-3 text-blue-400">
              <ShieldAlert className="h-6 w-6" />
              <h1 className="text-xl font-bold text-white">
                Administração da Plataforma VAZ (Acesso Restrito)
              </h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {adminCheck.reason === "unconfigured"
                ? "Acesso negado em modo fail-closed: o banco Supabase não está configurado neste ambiente (.env.local ausente)."
                : adminCheck.reason === "unauthenticated"
                  ? "Autentique-se com uma conta autorizada na allowlist platform_admins."
                  : "Sua conta não possui permissão ativa na tabela platform_admins."}
            </p>
          </div>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <Lock className="h-4 w-4 text-blue-400" />
              Catálogo estrutural de planos gerenciáveis pela VAZ
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {Object.values(PLANS_CATALOG).map((plano) => (
                <div
                  key={plano.codigo}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 p-4"
                >
                  <p className="text-xs font-bold tracking-wider text-blue-400 uppercase">
                    {plano.nome}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Até {plano.limiteProfissionais} profissional(is)
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {plano.limiteMensagensMes} mensagens/mês
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div className="flex items-center gap-4">
            <VazLogo href="/" inverted />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/20 px-3 py-1 text-xs font-semibold text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin VAZ: {adminCheck.adminName}
            </span>
          </div>
          <Link
            href="/dashboard"
            className="rounded-xl border border-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-900"
          >
            Ir para painel empresarial
          </Link>
        </header>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h1 className="text-lg font-bold text-white">
            Governança da Plataforma VAZ Agendamento
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Área independente das empresas para consulta de planos, assinaturas,
            suspensão com justificativa em `platform_audit_logs` e métricas de
            consumo.
          </p>
        </section>
      </div>
    </div>
  );
}
