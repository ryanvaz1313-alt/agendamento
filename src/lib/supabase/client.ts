import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnvConfig } from "./config";

/**
 * Cria o cliente Supabase para Client Components quando as variaveis
 * NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY estiverem definidas.
 */
export function createSupabaseBrowserClient() {
  const config = getSupabaseEnvConfig();

  if (!config) {
    throw new Error(
      "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY em .env.local."
    );
  }

  return createBrowserClient(config.url, config.anonKey);
}
