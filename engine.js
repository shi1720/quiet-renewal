import { model } from "./model-data.js";

export function probability({ declined, daysLate, priorMisses, renewals }) {
  const features = [1, Number(declined), daysLate / 21, priorMisses / 4, renewals / 18];
  const logOdds = features.reduce((total, value, i) => total + value * model.coefficients[i], 0);
  return 1 / (1 + Math.exp(-logOdds));
}

export function validatePledge(input) {
  const pledge = { ...input, id: input.id.trim(), label: input.label.trim() };
  if (!/^[a-zA-Z0-9_-]{1,36}$/.test(pledge.id)) {
    throw new Error("Reference must be 1–36 letters, numbers, underscores or hyphens.");
  }
  if (!pledge.label || pledge.label.length > 65) throw new Error("Enter a label of up to 65 characters.");
  for (const [field, min, max, label] of [
    ["sen", 100, 1_000_000, "Amount in sen"],
    ["daysLate", 1, 21, "Days overdue"],
    ["priorMisses", 0, Math.min(pledge.renewals, 4), "Previous misses"],
    ["renewals", 0, 18, "Previous renewals"],
  ]) {
    const value = pledge[field];
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new Error(`${label} must be a whole number between ${min} and ${max}.`);
    }
  }
  return { ...pledge, state: "due", receipt: null };
}

export function updatePledge(rows, id, action) {
  const pledge = rows.find((entry) => entry.id === id);
  if (!pledge) throw new Error("Pledge reference does not exist.");
  if (action === "remind" && pledge.state === "due" && pledge.consent) {
    return rows.map((entry) => entry === pledge ? { ...entry, state: "reminded" } : entry);
  }
  if (action === "optout" && pledge.consent && pledge.state !== "settled") {
    return rows.map((entry) => entry === pledge ? { ...entry, consent: false } : entry);
  }
  throw new Error("That action is unavailable for this pledge.");
}

export function recordReceipt(rows, id, receipt, sen) {
  const pledge = rows.find((entry) => entry.id === id);
  if (!pledge) throw new Error("Pledge reference does not exist.");
  if (!/^demo-[a-zA-Z0-9_-]{1,55}$/.test(receipt)) throw new Error("Use a sandbox receipt starting with demo-.");
  if (sen !== pledge.sen) throw new Error("Receipt amount must match the pledge in full.");
  const previous = rows.find((entry) => entry.receipt === receipt);
  if (previous === pledge) return rows;
  if (previous) throw new Error("This receipt belongs to a different pledge.");
  if (pledge.state === "settled") throw new Error("This pledge already has a receipt.");
  return rows.map((entry) => entry === pledge ? { ...entry, state: "settled", receipt } : entry);
}

export function completeSandboxCheckout(rows, id) {
  const pledge = rows.find((entry) => entry.id === id);
  if (!pledge) throw new Error("Pledge reference does not exist.");
  return recordReceipt(rows, id, `demo-checkout-${id}`, pledge.sen);
}

export function summarize(rows) {
  return rows.reduce((totals, pledge) => {
    if (pledge.state === "settled") {
      totals.settled += pledge.sen;
    } else {
      totals.outstanding += pledge.sen;
      totals.atRisk += pledge.sen * probability(pledge);
      totals.contactable += Number(pledge.consent && pledge.state === "due");
    }
    return totals;
  }, { settled: 0, outstanding: 0, atRisk: 0, contactable: 0 });
}
