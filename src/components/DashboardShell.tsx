"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  Settings,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { VazLogo } from "@/components/brand/VazLogo";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { PLANS_CATALOG } from "@/modules/assinaturas/plans";

const DASHBOARD_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/profissionais", label: "Profissionais", icon: UserCheck },
  { href: "/servicos", label: "Serviços", icon: Scissors },
  { href: "/financeiro", label: "Financeiro", icon: CircleDollarSign },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

export function DashboardShell({
  children,
  tenantName,
  tenantSlug,
  isAuthenticated,
}: {
  children: ReactNode;
  tenantName?: string;
  tenantSlug?: string;
  isAuthenticated: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { estabelecimento } = useAgendamentoStore();

  const activeName = tenantName ?? estabelecimento.nome;
  const activeSlug = tenantSlug || estabelecimento.slug;
  const plan = PLANS_CATALOG[estabelecimento.planoCodigo];

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1">
      {DASHBOARD_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
              active
                ? "bg-blue-600 text-white"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-zinc-200 bg-white p-5 lg:flex">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <VazLogo href="/dashboard" />
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <p className="truncate text-xs font-bold text-zinc-950">
              {activeName}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-600">
              Plano {plan.nome} • até {plan.limiteProfissionais} prof.
            </p>
          </div>

          {renderLinks()}
        </div>

        <div className="space-y-2 border-t border-zinc-100 pt-4">
          <Link
            href={`/agendar/${activeSlug}`}
            className="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-800 transition hover:border-blue-600 hover:text-blue-600"
          >
            <span>Página pública</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Admin Plataforma VAZ</span>
          </Link>

          {isAuthenticated && (
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            </form>
          )}
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 lg:hidden">
          <VazLogo href="/dashboard" compact />
          <div className="flex items-center gap-2">
            <Link
              href={`/agendar/${activeSlug}`}
              className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-800"
            >
              Link público
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Abrir menu"
              className="rounded-lg border border-zinc-200 p-2 text-zinc-800"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="border-b border-zinc-200 bg-white px-4 py-4 lg:hidden">
            {renderLinks(() => setMobileOpen(false))}
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
