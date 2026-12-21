import assert from "node:assert/strict";
import test from "node:test";
import {
  completeSandboxCheckout, probability, recordReceipt, summarize, updatePledge, validatePledge,
} from "../site/engine.js";

const pledge = validatePledge({
  id: "care-1", label: "Care club", sen: 3000, daysLate: 10,
  priorMisses: 1, renewals: 5, declined: true, consent: true,
});

test("higher collection risk increases estimated shortfall", () => {
  const worse = { ...pledge, daysLate: 18 };
  assert.ok(probability(worse) > probability(pledge));
  assert.ok(summarize([worse]).atRisk > summarize([pledge]).atRisk);
  assert.equal(summarize([worse]).outstanding, 3000);
});

test("a donor can receive one simulated reminder and can opt out", () => {
  const first = updatePledge([pledge], pledge.id, "remind");
  assert.equal(summarize(first).contactable, 0);
  assert.throws(() => updatePledge(first, pledge.id, "remind"), /unavailable/);
  const optout = updatePledge([pledge], pledge.id, "optout");
  assert.throws(() => updatePledge(optout, pledge.id, "remind"), /unavailable/);
  assert.equal(summarize(optout).atRisk, summarize([pledge]).atRisk);
});

test("settlement checks reconcile the exact amount and replay idempotently", () => {
  const lines = [pledge, { ...pledge, id: "care-2" }];
  assert.throws(() => recordReceipt(lines, "care-1", "demo-a", 5), /match/);
  const settled = recordReceipt(lines, "care-1", "demo-a", 3000);
  assert.strictEqual(recordReceipt(settled, "care-1", "demo-a", 3000), settled);
  assert.throws(() => recordReceipt(settled, "care-2", "demo-a", 3000), /different/);
  assert.throws(() => recordReceipt(settled, "care-1", "demo-b", 3000), /already/);
  assert.throws(() => recordReceipt(settled, "care-2", "live-payment", 3000), /sandbox/);
  assert.equal(summarize(settled).outstanding, 3000);
  assert.equal(summarize(settled).settled, 3000);
});

test("bad histories and fractional or out-of-range amounts are rejected", () => {
  for (const patch of [{ renewals: 0 }, { daysLate: 22 }, { sen: 100.5 }, { label: " " }, { id: "=SUM()" }]) {
    assert.throws(() => validatePledge({ ...pledge, ...patch }));
  }
});

test("sandbox checkout reconciles only the selected pledge and replays once", () => {
  const other = { ...pledge, id: "care-2" };
  const settled = completeSandboxCheckout([pledge, other], other.id);
  assert.equal(settled[1].receipt, "demo-checkout-care-2");
  assert.strictEqual(settled[0], pledge);
  assert.equal(summarize(settled).settled, other.sen);
  assert.strictEqual(completeSandboxCheckout(settled, other.id), settled);
  assert.throws(() => completeSandboxCheckout(settled, "unknown"), /does not exist/);
});
