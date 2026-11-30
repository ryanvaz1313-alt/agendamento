"use client";

import { useActionState, useState } from "react";
import { Building2 } from "lucide-react";
import { onboardingAction, type ActionFeedback } from "@/app/actions/auth";
import { VazLogo } from "@/components/brand/VazLogo";

const initialState: ActionFeedback = {};

function toSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function OnboardingPage() {
  const [state, formAction, pending] = useActionState(
    onboardingAction,
    initialState
  );
  const [slug, setSlug] = useState("");

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-6 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="space-y-2">
          <VazLogo />
          <h1 className="pt-3 text-2xl font-bold tracking-tight text-zinc-950">
            Configure sua empresa
          </h1>
          <p className="text-sm text-zinc-600">
            Defina o nome e o link público de agendamento dos seus clientes.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          <div>
            <label
              htmlFor="nome"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
            >
              Nome da empresa
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              required
              onChange={(e) => setSlug(toSlug(e.target.value))}
              placeholder="Ex.: Studio Vaz Beleza"
              className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="slug"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
            >
              Link público personalizado
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-zinc-300 focus-within:border-blue-600">
              <span className="border-r border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs font-medium text-zinc-500">
                agende.vaztech.com.br/
              </span>
              <input
                id="slug"
                name="slug"
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(toSlug(e.target.value))}
                placeholder="studio-vaz"
                className="w-full px-3 py-2.5 text-sm text-zinc-950 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="telefone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
              >
                WhatsApp da empresa
              </label>
              <input
                id="telefone"
                name="telefone"
                type="tel"
                required
                placeholder="(11) 99999-9999"
                className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="endereco"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
              >
                Endereço
              </label>
              <input
                id="endereco"
                name="endereco"
                type="text"
                required
                placeholder="Rua, número e bairro"
                className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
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
            <Building2 className="h-4 w-4" />
            <span>{pending ? "Criando empresa..." : "Finalizar e abrir painel"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
