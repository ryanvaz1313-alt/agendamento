import Link from "next/link";

interface VazLogoProps {
  href?: string;
  inverted?: boolean;
  compact?: boolean;
}

/**
 * Identidade oficial VAZ Agendamento:
 * "VAZ" em destaque principal e "AGENDAMENTO" menor como identificação do produto.
 */
export function VazLogo({
  href = "/",
  inverted = false,
  compact = false,
}: VazLogoProps) {
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-black tracking-tighter ${
          inverted
            ? "bg-blue-600 text-white"
            : "bg-zinc-950 text-white ring-1 ring-zinc-900"
        }`}
      >
        <span className="text-blue-400">V</span>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-black tracking-tight ${
            compact ? "text-base" : "text-lg"
          } ${inverted ? "text-white" : "text-zinc-950"}`}
        >
          VAZ
        </span>
        <span
          className={`mt-0.5 text-[9px] font-semibold tracking-[0.22em] uppercase ${
            inverted ? "text-blue-300" : "text-blue-600"
          }`}
        >
          AGENDAMENTO
        </span>
      </span>
    </span>
  );

  if (!href) {
    return content;
  }

  return <Link href={href}>{content}</Link>;
}
