"use server";

import { revalidatePath } from "next/cache";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminStatusSchema } from "@/lib/validation/schemas";

export async function alterarStatusEmpresaAdminAction(
  payload: unknown
): Promise<{ ok: boolean; error?: string }> {
  const adminCheck = await requirePlatformAdmin();
  if (!adminCheck.authorized) {
    return {
      ok: false,
      error: "Acesso negado: privilégio administrativo VAZ necessário.",
    };
  }

  const parsed = adminStatusSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_alterar_status_empresa", {
    p_estabelecimento_id: parsed.data.estabelecimentoId,
    p_suspender: parsed.data.suspender,
    p_justificativa: parsed.data.justificativa,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  return { ok: true };
}
