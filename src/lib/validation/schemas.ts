import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
  password: z.string().min(6, "A senha deve ter ao menos 6 caracteres."),
});

export const cadastroSchema = z.object({
  nome: z.string().trim().min(2, "Informe seu nome completo."),
  email: z.string().trim().email("Informe um e-mail válido."),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres."),
});

export const onboardingSchema = z.object({
  nome: z.string().trim().min(2, "Nome da empresa é obrigatório.").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use apenas letras minúsculas, números e hífens (ex.: studio-vaz)."
    )
    .min(3, "Slug muito curto.")
    .max(60),
  telefone: z.string().trim().min(8, "Telefone inválido.").max(24),
  endereco: z.string().trim().min(4, "Endereço inválido.").max(180),
});

export const publicBookingSchema = z.object({
  slug: z.string().trim().min(2),
  servicoId: z.string().trim().min(1, "Selecione um serviço."),
  profissionalId: z.string().trim().min(1, "Selecione um profissional."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido."),
  clienteNome: z.string().trim().min(2, "Informe seu nome completo.").max(100),
  clienteTelefone: z
    .string()
    .trim()
    .min(8, "Informe um WhatsApp válido.")
    .max(24),
  observacoes: z.string().trim().max(400).optional(),
  consentimentoWhatsapp: z.literal(true, {
    error: "Aceite a política de comunicação para confirmar o agendamento.",
  }),
});

export const servicoSchema = z.object({
  nome: z.string().trim().min(2, "Nome do serviço é obrigatório.").max(80),
  descricao: z.string().trim().max(240).default(""),
  duracaoMinutos: z.coerce.number().int().min(5).max(480),
  bufferMinutos: z.coerce.number().int().min(0).max(120).default(0),
  precoCentavos: z.coerce.number().int().min(0).max(10_000_000),
  ativo: z.boolean().default(true),
});

export const profissionalSchema = z.object({
  nome: z.string().trim().min(2, "Nome é obrigatório.").max(80),
  especialidade: z.string().trim().min(2, "Especialidade é obrigatória.").max(80),
  corAgenda: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.")
    .default("#2563EB"),
  ativo: z.boolean().default(true),
  servicoIds: z.array(z.string()).default([]),
});

export const clienteSchema = z.object({
  nome: z.string().trim().min(2, "Nome do cliente é obrigatório.").max(100),
  telefone: z.string().trim().min(8, "Telefone/WhatsApp inválido.").max(24),
  email: z
    .string()
    .trim()
    .email("E-mail inválido.")
    .optional()
    .or(z.literal("")),
  observacoes: z.string().trim().max(400).optional(),
  consentimentoWhatsapp: z.boolean().default(false),
});

export const configuracaoEmpresaSchema = z.object({
  nome: z.string().trim().min(2).max(100),
  telefone: z.string().trim().min(8).max(24),
  endereco: z.string().trim().min(4).max(180),
  corPrimaria: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  antecedenciaMinimaMinutos: z.coerce.number().int().min(0).max(10080),
  janelaMaximaDias: z.coerce.number().int().min(1).max(365),
  politicaCancelamento: z.string().trim().min(5).max(500),
  confirmacaoAutomatica: z.boolean(),
});

export const adminStatusSchema = z.object({
  estabelecimentoId: z.string().min(1),
  suspender: z.boolean(),
  justificativa: z
    .string()
    .trim()
    .min(5, "Informe uma justificativa com ao menos 5 caracteres.")
    .max(300),
});
