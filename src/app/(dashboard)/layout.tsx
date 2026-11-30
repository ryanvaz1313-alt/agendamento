import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { resolveActiveTenant } from "@/lib/tenant/context";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const tenant = await resolveActiveTenant();

  if (tenant.mode === "unauthenticated") {
    if (tenant.reason === "no_company") {
      redirect("/onboarding");
    }
    redirect("/login");
  }

  if (tenant.mode === "authenticated" && tenant.suspenso) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-zinc-950">
            Conta empresarial suspensa
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            O acesso operacional de <strong>{tenant.estabelecimentoNome}</strong>{" "}
            está temporariamente suspenso. Entre em contato com o suporte VAZ
            Technologies.
          </p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      tenantName={
        tenant.mode === "authenticated" ? tenant.estabelecimentoNome : undefined
      }
      tenantSlug={
        tenant.mode === "authenticated" ? tenant.estabelecimentoSlug : undefined
      }
      isAuthenticated={tenant.mode === "authenticated"}
    >
      {children}
    </DashboardShell>
  );
}
