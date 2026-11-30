import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type PapelMembro =
  | "proprietario"
  | "gerente"
  | "profissional"
  | "recepcao";

export interface TenantContextAuthenticated {
  mode: "authenticated";
  userId: string;
  userEmail: string | null;
  estabelecimentoId: string;
  estabelecimentoNome: string;
  estabelecimentoSlug: string;
  papel: PapelMembro;
  suspenso: boolean;
}

export interface TenantContextUnconfigured {
  mode: "unconfigured";
}

export interface TenantContextUnauthenticated {
  mode: "unauthenticated";
  reason: "no_session" | "no_company";
  userId?: string;
}

export type TenantResolution =
  | TenantContextAuthenticated
  | TenantContextUnconfigured
  | TenantContextUnauthenticated;

/**
 * Resolve o contexto multiempresa no servidor.
 * Nunca aceita estabelecimentoId arbitrário vindo do navegador sem vínculo ativo em membros_estabelecimento.
 */
export async function resolveActiveTenant(): Promise<TenantResolution> {
  if (!isSupabaseConfigured()) {
    return { mode: "unconfigured" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { mode: "unauthenticated", reason: "no_session" };
    }

    const { data: vinculo, error: memberError } = await supabase
      .from("membros_estabelecimento")
      .select(
        "estabelecimento_id, papel, estabelecimentos(nome, slug, suspenso_em, ativo)"
      )
      .eq("user_id", user.id)
      .eq("ativo", true)
      .limit(1)
      .maybeSingle();

    if (memberError || !vinculo) {
      return {
        mode: "unauthenticated",
        reason: "no_company",
        userId: user.id,
      };
    }

    const estabRaw = vinculo.estabelecimentos as unknown as {
      nome: string;
      slug: string;
      suspenso_em: string | null;
      ativo: boolean;
    } | null;

    return {
      mode: "authenticated",
      userId: user.id,
      userEmail: user.email ?? null,
      estabelecimentoId: vinculo.estabelecimento_id as string,
      estabelecimentoNome: estabRaw?.nome ?? "Empresa",
      estabelecimentoSlug: estabRaw?.slug ?? "",
      papel: vinculo.papel as PapelMembro,
      suspenso: Boolean(estabRaw?.suspenso_em) || estabRaw?.ativo === false,
    };
  } catch {
    return { mode: "unauthenticated", reason: "no_session" };
  }
}

export function canManageSettings(papel: PapelMembro): boolean {
  return papel === "proprietario" || papel === "gerente";
}

export function canManageFinance(papel: PapelMembro): boolean {
  return papel === "proprietario" || papel === "gerente" || papel === "recepcao";
}
