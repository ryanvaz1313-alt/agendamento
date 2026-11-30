"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, CalendarDays, Home, Scissors } from "lucide-react";
import { VazLogo } from "@/components/brand/VazLogo";

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: Home },
  { href: "/agendar", label: "Agendar Online", icon: CalendarCheck },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/servicos", label: "Serviços & Equipe", icon: Scissors },
];

export function Navbar() {
  const pathname = usePathname();

  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/cadastro") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/clientes") ||
    pathname.startsWith("/profissionais") ||
    pathname.startsWith("/financeiro") ||
    pathname.startsWith("/relatorios") ||
    pathname.startsWith("/configuracoes") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/agendar/")
  ) {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <VazLogo />

        <nav className="flex flex-wrap items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/login"
            className="ml-1 inline-flex items-center rounded-lg bg-zinc-950 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
