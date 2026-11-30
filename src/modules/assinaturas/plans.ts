export type PlanoCodigo = "essencial" | "profissional" | "equipe";

export type StatusAssinatura =
  | "trialing"
  | "active"
  | "past_due"
  | "cancelled"
  | "suspended";

export interface PlanDefinition {
  codigo: PlanoCodigo;
  nome: string;
  subtitulo: string;
  precoMensal: number; // em reais (BRL)
  limiteProfissionais: number;
  limiteMensagensMes: number;
  permiteRelatorios: boolean;
  nivelFinanceiro: "nenhum" | "basico" | "avancado";
  permitePermissoesEquipe: boolean;
  nivelPersonalizacao: "basica" | "intermediaria" | "completa";
  destaques: string[];
}

export const PLANS_CATALOG: Record<PlanoCodigo, PlanDefinition> = {
  essencial: {
    codigo: "essencial",
    nome: "Essencial",
    subtitulo: "Para profissionais autônomos",
    precoMensal: 55,
    limiteProfissionais: 1,
    limiteMensagensMes: 100,
    permiteRelatorios: false,
    nivelFinanceiro: "nenhum",
    permitePermissoesEquipe: false,
    nivelPersonalizacao: "basica",
    destaques: [
      "1 profissional ativo",
      "Agenda completa",
      "Cadastro de clientes e serviços",
      "Link público de agendamento",
      "Personalização básica",
      "Notificações limitadas (até 100/mês)",
    ],
  },
  profissional: {
    codigo: "profissional",
    nome: "Profissional",
    subtitulo: "Para negócios em crescimento",
    precoMensal: 105,
    limiteProfissionais: 3,
    limiteMensagensMes: 500,
    permiteRelatorios: true,
    nivelFinanceiro: "basico",
    permitePermissoesEquipe: false,
    nivelPersonalizacao: "intermediaria",
    destaques: [
      "Até 3 profissionais ativos",
      "Agendas individuais por profissional",
      "Relatórios de desempenho",
      "Financeiro básico (recebidos e pendentes)",
      "Notificações ampliadas (até 500/mês)",
    ],
  },
  equipe: {
    codigo: "equipe",
    nome: "Equipe",
    subtitulo: "Para salões, clínicas e barbearias completas",
    precoMensal: 210,
    limiteProfissionais: 10,
    limiteMensagensMes: 2000,
    permiteRelatorios: true,
    nivelFinanceiro: "avancado",
    permitePermissoesEquipe: true,
    nivelPersonalizacao: "completa",
    destaques: [
      "Até 10 profissionais ativos",
      "Permissões avançadas de equipe (RBAC)",
      "Relatórios avançados e recorrência",
      "Financeiro avançado por período",
      "Personalização completa da página pública",
    ],
  },
};

export interface QuotaStatus {
  used: number;
  limit: number;
  percent: number;
  level: "ok" | "warning" | "alert" | "blocked";
  canIncrement: boolean;
}

export function evaluateQuota(
  used: number,
  limit: number,
  increment = 1
): QuotaStatus {
  const safeLimit = Math.max(1, limit);
  const percent = Math.round((used / safeLimit) * 100);
  const canIncrement = used + increment <= limit;

  let level: QuotaStatus["level"] = "ok";
  if (used >= limit) {
    level = "blocked";
  } else if (percent >= 90) {
    level = "alert";
  } else if (percent >= 80) {
    level = "warning";
  }

  return { used, limit, percent, level, canIncrement };
}

export function canAddActiveProfessional(
  plano: PlanoCodigo,
  activeCount: number
): boolean {
  const def = PLANS_CATALOG[plano];
  return activeCount < def.limiteProfissionais;
}
