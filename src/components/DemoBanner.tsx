import { Database } from "lucide-react";

export function DemoBanner({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  if (supabaseConfigured) {
    return null;
  }

  return (
    <div className="border-b border-blue-200 bg-blue-50 px-4 py-2 text-xs text-zinc-800 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <Database className="h-3.5 w-3.5 shrink-0 text-blue-600" />
        <p>
          <strong>Ambiente local sem Supabase:</strong> configure{" "}
          <code className="rounded bg-blue-100 px-1 font-mono text-blue-900">
            .env.local
          </code>{" "}
          e aplique as migrations SQL para ativar autenticação, RLS e gravação
          em banco de dados.
        </p>
      </div>
    </div>
  );
}
