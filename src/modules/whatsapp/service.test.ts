import assert from "node:assert/strict";
import test from "node:test";
import { prepareWhatsappNotification } from "./service.ts";

test("bloqueia envio sem consentimento, quando desativado ou sem cota", () => {
  const baseConfig = {
    ativo: true,
    enviarConfirmacao: true,
    enviarLembrete24h: true,
    enviarCancelamento: true,
    enviarRemarcacao: true,
    mensagensUsadasMes: 10,
  };

  const semConsent = prepareWhatsappNotification({
    agendamentoId: "a1",
    clienteNome: "Carlos",
    clienteTelefone: "11999990000",
    consentimentoWhatsapp: false,
    tipoEvento: "confirmacao",
    config: baseConfig,
    plano: "essencial",
    estabelecimentoNome: "Studio VAZ",
    dataHoraFormatada: "30/11/2026 às 10:00",
    servicoNome: "Corte",
  });
  assert.equal(semConsent.status, "sem_consentimento");

  const desativado = prepareWhatsappNotification({
    agendamentoId: "a1",
    clienteNome: "Carlos",
    clienteTelefone: "11999990000",
    consentimentoWhatsapp: true,
    tipoEvento: "confirmacao",
    config: { ...baseConfig, ativo: false },
    plano: "essencial",
    estabelecimentoNome: "Studio VAZ",
    dataHoraFormatada: "30/11/2026 às 10:00",
    servicoNome: "Corte",
  });
  assert.equal(desativado.status, "desativado");

  const semCota = prepareWhatsappNotification({
    agendamentoId: "a1",
    clienteNome: "Carlos",
    clienteTelefone: "11999990000",
    consentimentoWhatsapp: true,
    tipoEvento: "confirmacao",
    config: { ...baseConfig, mensagensUsadasMes: 100 },
    plano: "essencial",
    estabelecimentoNome: "Studio VAZ",
    dataHoraFormatada: "30/11/2026 às 10:00",
    servicoNome: "Corte",
  });
  assert.equal(semCota.status, "bloqueado_cota");
});
