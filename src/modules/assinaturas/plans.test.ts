import assert from "node:assert/strict";
import test from "node:test";
import {
  PLANS_CATALOG,
  canAddActiveProfessional,
  evaluateQuota,
} from "./plans.ts";

test("limites de profissionais respeitam os três planos comerciais", () => {
  assert.equal(PLANS_CATALOG.essencial.limiteProfissionais, 1);
  assert.equal(PLANS_CATALOG.profissional.limiteProfissionais, 3);
  assert.equal(PLANS_CATALOG.equipe.limiteProfissionais, 10);

  assert.equal(canAddActiveProfessional("essencial", 0), true);
  assert.equal(canAddActiveProfessional("essencial", 1), false);
  assert.equal(canAddActiveProfessional("profissional", 2), true);
  assert.equal(canAddActiveProfessional("profissional", 3), false);
  assert.equal(canAddActiveProfessional("equipe", 9), true);
  assert.equal(canAddActiveProfessional("equipe", 10), false);
});

test("evaluateQuota classifica corretamente 80%, 90% e 100%", () => {
  assert.equal(evaluateQuota(79, 100).level, "ok");
  assert.equal(evaluateQuota(80, 100).level, "warning");
  assert.equal(evaluateQuota(90, 100).level, "alert");
  const blocked = evaluateQuota(100, 100);
  assert.equal(blocked.level, "blocked");
  assert.equal(blocked.canIncrement, false);
});
