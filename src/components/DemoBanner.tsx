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
    <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-900 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <Database className="h-3.5 w-3.5 shrink-0 text-amber-700" />
        <p>
          <strong>Modo demonstração local:</strong> os agendamentos são salvos
          apenas no navegador. Configure <code className="rounded bg-amber-100 px-1">.env.local</code>{" "}
          e aplique a migration SQL para persistência real no Supabase.
        </p>
      </div>
    </div>
  );
}
