"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveActiveTenant } from "@/lib/tenant/context";
import { publicBookingSchema } from "@/lib/validation/schemas";
import { buildSaoPauloIso } from "@/modules/agendamento/slots";

export interface ServerBookingResult {
  ok: boolean;
  mode: "supabase" | "demo";
  error?: string;
  data?: {
    agendamentoId: string;
    status: string;
  };
}

/**
 * Server Action para reserva pública.
 * Quando Supabase está configurado, invoca a RPC atômica `reservar_agendamento_publico`
 * com validação server-side e proteção contra concorrência (btree_gist + lock).
 */
export async function reservarPublicoAction(
  payload: unknown
): Promise<ServerBookingResult> {
  const parsed = publicBookingSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      mode: isSupabaseConfigured() ? "supabase" : "demo",
      error: parsed.error.issues[0]?.message ?? "Dados de agendamento inválidos.",
    };
  }

  if (!isSupabaseConfigured()) {
    return { ok: true, mode: "demo" };
  }

  const supabase = await createSupabaseServerClient();
  const inicioIso = buildSaoPauloIso(parsed.data.date, parsed.data.hora);

  const { data, error } = await supabase.rpc("reservar_agendamento_publico", {
    p_slug: parsed.data.slug,
    p_servico_id: parsed.data.servicoId,
    p_profissional_id: parsed.data.profissionalId,
    p_inicio: inicioIso,
    p_cliente_nome: parsed.data.clienteNome,
    p_cliente_telefone: parsed.data.clienteTelefone,
    p_observacoes: parsed.data.observacoes ?? null,
    p_consentimento_whatsapp: parsed.data.consentimentoWhatsapp,
  });

  if (error) {
    return { ok: false, mode: "supabase", error: error.message };
  }

  revalidatePath(`/agendar/${parsed.data.slug}`);
  revalidatePath("/agenda");
  revalidatePath("/dashboard");

  const result = data as { agendamento_id: string; status: string } | null;
  return {
    ok: true,
    mode: "supabase",
    data: result
      ? { agendamentoId: result.agendamento_id, status: result.status }
      : undefined,
  };
}

export async function atualizarStatusAgendamentoAction(
  agendamentoId: string,
  novoStatus: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: true };
  }

  const tenant = await resolveActiveTenant();
  if (tenant.mode !== "authenticated") {
    return { ok: false, error: "Sessão inválida ou empresa não vinculada." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("agendamentos")
    .update({ status: novoStatus })
    .eq("id", agendamentoId)
    .eq("estabelecimento_id", tenant.estabelecimentoId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  return { ok: true };
}
