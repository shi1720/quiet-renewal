import { model } from "./model-data.js";
import {
  completeSandboxCheckout, probability, recordReceipt, summarize, updatePledge, validatePledge,
} from "./engine.js?v=2";

const byId = (id) => document.getElementById(id);
const money = new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" });
const format = (sen) => money.format(sen / 100);
const seed = [
  ["care-18", "Foster care circle", 8500, 17, 2, 8, true, true],
  ["care-23", "Clinic transport fund", 4500, 11, 1, 5, true, false],
  ["care-31", "Shelter meal club", 3500, 7, 0, 12, false, true],
  ["care-43", "Community cat clinic", 7200, 14, 3, 9, true, true],
];
const makeSeed = () => seed.map(([id, label, sen, daysLate, priorMisses, renewals, declined, consent]) =>
  validatePledge({ id, label, sen, daysLate, priorMisses, renewals, declined, consent }));
let pledges = makeSeed();

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function announce(text, error = false) {
  const notice = byId("notice");
  notice.hidden = false;
  notice.classList.toggle("error", error);
  notice.textContent = text;
}

function act(id, action) {
  pledges = updatePledge(pledges, id, action);
  render();
  announce(action === "remind" ? "Sandbox reminder marked sent." : "Billing reminder consent removed.");
  byId("notice").focus();
}

function button(text, label, callback) {
  const control = el("button", text);
  control.type = "button";
  control.setAttribute("aria-label", label);
  control.addEventListener("click", callback);
  return control;
}

let receiptPledgeId;
let checkoutPledgeId;
function openReceipt(pledge) {
  receiptPledgeId = pledge.id;
  byId("receipt-context").textContent = `${pledge.label} · ${format(pledge.sen)}`;
  byId("receipt-id").value = `demo-${pledge.id}`;
  byId("receipt-rm").value = (pledge.sen / 100).toFixed(2);
  byId("receipt-error").textContent = "";
  byId("receipt-dialog").showModal();
}

function openCheckout(pledge) {
  checkoutPledgeId = pledge.id;
  byId("checkout-context").textContent = `${pledge.label} · ${format(pledge.sen)}`;
  byId("checkout-error").textContent = "";
  byId("checkout-dialog").showModal();
}

function renderRow(pledge) {
  const row = el("article", null, "row");
  const heading = el("div", null, "row-heading");
  const settled = pledge.state === "settled";
  const label = settled ? "Receipt recorded" : !pledge.consent ? "No reminder consent"
    : pledge.state === "reminded" ? "Reminder recorded" : "Eligible for reminder";
  heading.append(el("span", pledge.label, "row-name"), el("span", label, `row-tag ${pledge.state}`));
  const meta = settled
    ? `${pledge.id} · ${format(pledge.sen)} · ${pledge.receipt}`
    : `${pledge.id} · ${format(pledge.sen)} · ${pledge.daysLate} days overdue · ${Math.round(probability(pledge) * 100)}% modeled risk`;
  row.append(heading, el("div", meta, "row-meta"));
  if (!settled) {
    const actions = el("div", null, "actions");
    if (pledge.consent && pledge.state === "due") {
      actions.append(button("Simulate reminder", `Simulate reminder for ${pledge.label}`, () => act(pledge.id, "remind")));
    }
    if (pledge.consent) {
      actions.append(button("Remove consent", `Remove consent for ${pledge.label}`, () => act(pledge.id, "optout")));
    }
    actions.append(button("Record receipt", `Record receipt for ${pledge.label}`, () => openReceipt(pledge)));
    actions.append(button("Try donor checkout", `Try donor checkout for ${pledge.label}`, () => openCheckout(pledge)));
    row.append(actions);
  }
  return row;
}

function render() {
  const totals = summarize(pledges);
  byId("outstanding").textContent = format(totals.outstanding);
  byId("risk").textContent = format(Math.round(totals.atRisk));
  byId("settled").textContent = format(totals.settled);
  byId("contactable").textContent = totals.contactable;
  const eligibility = (p) => p.state === "settled" ? 2 : Number(!p.consent || p.state !== "due");
  const sorted = [...pledges].sort((a, b) => eligibility(a) - eligibility(b)
    || b.sen * probability(b) - a.sen * probability(a));
  byId("queue").replaceChildren(...sorted.map(renderRow));
}

byId("add").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  try {
    const pledge = validatePledge({
      id: data.get("id"), label: data.get("label"),
      sen: Math.round(100 * Number(data.get("amount"))), daysLate: Number(data.get("days")),
      priorMisses: Number(data.get("misses")), renewals: Number(data.get("renewals")),
      declined: data.has("declined"), consent: data.has("consent"),
    });
    if (pledges.some((entry) => entry.id === pledge.id)) throw new Error("That pledge reference already exists.");
    if (pledges.length >= 100) throw new Error("The demo allows up to 100 sandbox pledges.");
    pledges.push(pledge);
    event.currentTarget.reset();
    render();
    announce("Sandbox pledge added.");
  } catch (error) {
    announce(error.message, true);
  }
  byId("notice").focus();
});

byId("receipt-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  try {
    pledges = recordReceipt(pledges, receiptPledgeId, data.get("receipt"), Math.round(100 * Number(data.get("amount"))));
    byId("receipt-dialog").close();
    render();
    announce("Sandbox receipt recorded. No money moved.");
    byId("notice").focus();
  } catch (error) {
    byId("receipt-error").textContent = error.message;
  }
});

byId("cancel").addEventListener("click", () => byId("receipt-dialog").close());
byId("checkout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    pledges = completeSandboxCheckout(pledges, checkoutPledgeId);
    byId("checkout-dialog").close();
    render();
    announce("Sandbox checkout completed and receipt reconciled. No money moved.");
    byId("notice").focus();
  } catch (error) {
    byId("checkout-error").textContent = error.message;
  }
});
byId("cancel-checkout").addEventListener("click", () => byId("checkout-dialog").close());
byId("reset").addEventListener("click", () => {
  pledges = makeSeed();
  byId("add").reset();
  render();
  announce("Sandbox reset to its four example pledges.");
});
const { holdout } = model.metrics;
byId("model-result").textContent = `Synthetic Brier score: ${holdout.model.brier.toFixed(3)} vs. ${holdout.days_only.brier.toFixed(3)} for days overdue alone. Lower is better.`;
render();
