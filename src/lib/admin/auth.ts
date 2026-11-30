import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface PlatformAdminCheck {
  authorized: boolean;
  reason: "ok" | "unconfigured" | "unauthenticated" | "forbidden";
  adminName?: string;
  userId?: string;
}

/**
 * Verificação fail-closed para a área administrativa exclusiva da VAZ Technologies.
 * Qualquer ausência de configuração, sessão ou registro ativo em platform_admins nega acesso.
 */
export async function requirePlatformAdmin(): Promise<PlatformAdminCheck> {
  if (!isSupabaseConfigured()) {
    return { authorized: false, reason: "unconfigured" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { authorized: false, reason: "unauthenticated" };
    }

    const { data: adminRow, error: adminError } = await supabase
      .from("platform_admins")
      .select("nome, ativo")
      .eq("user_id", user.id)
      .eq("ativo", true)
      .maybeSingle();

    if (adminError || !adminRow) {
      return { authorized: false, reason: "forbidden", userId: user.id };
    }

    return {
      authorized: true,
      reason: "ok",
      adminName: adminRow.nome as string,
      userId: user.id,
    };
  } catch {
    return { authorized: false, reason: "forbidden" };
  }
}
