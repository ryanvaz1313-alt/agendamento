"use server";

import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  cadastroSchema,
  loginSchema,
  onboardingSchema,
} from "@/lib/validation/schemas";

export interface ActionFeedback {
  error?: string;
  success?: string;
}

export async function loginAction(
  _prevState: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY em .env.local.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: "E-mail ou senha inválidos." };
  }

  redirect("/dashboard");
}

export async function cadastroAction(
  _prevState: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase não configurado. Defina as variáveis de ambiente antes de cadastrar contas reais.",
    };
  }

  const parsed = cadastroSchema.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { nome: parsed.data.nome },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    redirect("/onboarding");
  }

  return {
    success:
      "Conta criada! Verifique seu e-mail para confirmar o cadastro e acessar o onboarding.",
  };
}

export async function onboardingAction(
  _prevState: ActionFeedback,
  formData: FormData
): Promise<ActionFeedback> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase não configurado. Conecte o banco para criar empresas reais.",
    };
  }

  const parsed = onboardingSchema.safeParse({
    nome: formData.get("nome"),
    slug: formData.get("slug"),
    telefone: formData.get("telefone"),
    endereco: formData.get("endereco"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("criar_empresa_onboarding", {
    p_nome: parsed.data.nome,
    p_slug: parsed.data.slug,
    p_telefone: parsed.data.telefone,
    p_endereco: parsed.data.endereco,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Este identificador (slug) já está em uso." };
    }
    return { error: error.message };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
