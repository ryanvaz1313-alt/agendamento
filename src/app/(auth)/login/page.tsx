"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Lock } from "lucide-react";
import { loginAction, type ActionFeedback } from "@/app/actions/auth";
import { VazLogo } from "@/components/brand/VazLogo";

const initialState: ActionFeedback = {};

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="space-y-2">
          <VazLogo />
          <h1 className="pt-3 text-2xl font-bold tracking-tight text-zinc-950">
            Entrar no painel
          </h1>
          <p className="text-sm text-zinc-600">
            Acesse a agenda, clientes e configurações da sua empresa.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
            >
              E-mail profissional
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="voce@suaempresa.com.br"
              className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
            >
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </div>

          {state.error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            <span>{pending ? "Entrando..." : "Entrar"}</span>
          </button>
        </form>

        <div className="space-y-3 border-t border-zinc-100 pt-4 text-center text-xs text-zinc-600">
          <p>
            Ainda não tem conta?{" "}
            <Link
              href="/cadastro"
              className="font-semibold text-blue-600 hover:underline"
            >
              Criar conta empresarial
            </Link>
          </p>
          <p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-medium text-zinc-800 hover:text-blue-600"
            >
              <span>Explorar modo demonstração local</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
