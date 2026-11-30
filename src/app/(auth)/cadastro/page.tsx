"use client";

import Link from "next/link";
import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import { cadastroAction, type ActionFeedback } from "@/app/actions/auth";
import { VazLogo } from "@/components/brand/VazLogo";

const initialState: ActionFeedback = {};

export default function CadastroPage() {
  const [state, formAction, pending] = useActionState(
    cadastroAction,
    initialState
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="space-y-2">
          <VazLogo />
          <h1 className="pt-3 text-2xl font-bold tracking-tight text-zinc-950">
            Criar conta no VAZ Agendamento
          </h1>
          <p className="text-sm text-zinc-600">
            Cadastre sua conta de proprietário para configurar sua empresa.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          <div>
            <label
              htmlFor="nome"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
            >
              Seu nome
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              required
              placeholder="Ex.: Mariana Vaz"
              className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
            >
              E-mail
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="voce@suaempresa.com.br"
              className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
            >
              Senha (mínimo 8 caracteres)
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none"
            />
          </div>

          {state.error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {state.error}
            </p>
          )}
          {state.success && (
            <p className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-blue-800">
              {state.success}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            <span>{pending ? "Criando conta..." : "Continuar"}</span>
          </button>
        </form>

        <p className="border-t border-zinc-100 pt-4 text-center text-xs text-zinc-600">
          Já possui conta?{" "}
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            Fazer login
          </Link>
        </p>
      </div>
    </div>
  );
}
