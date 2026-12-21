# Quiet Renewal

Quiet Renewal is a browser-based sandbox for recovering overdue monthly pet shelter pledges. A small logistic model estimates the probability that a pledge stays unpaid in the current cycle. The queue brings eligible, higher-value reminders forward and tracks simulated receipts.

## Run

[Open the live sandbox](https://shi1720.github.io/quiet-renewal/).

Run `python3 -m http.server 8898 --bind 127.0.0.1 --directory site` from this directory. Open the displayed localhost address. The static files also work on an HTTPS static host. No third-party services, credentials, or real donor records are required. Refresh or reset to return to the four fixtures.

1. Add a fictional overdue pledge or select a fixture.
2. Simulate a billing reminder for a donor who opted in. Remove consent to test suppression. The sandbox allows at most one reminder per pledge.
3. Open donor checkout and confirm a simulated gift, or manually record a simulated provider receipt. An incorrect amount or a receipt already applied to a different pledge fails reconciliation. Replaying the same receipt for the same pledge leaves the ledger unchanged.
4. Compare overdue totals, modeled shortfall and reconciled receipts. Shortfall and receipts update immediately.

## Model

Run `python3 train.py` from this directory to regenerate `site/model-data.js`, and `node --test` to test model-driven ordering inputs and receipt handling. `quiet-renewal.ipynb` contains self-contained training, baselines, holdout and stress tests with no downloads.

The synthetic generator describes separate billing-event cohorts. The model estimates non-payment under the simulated historical policy. It does not estimate how many pledges a reminder will recover. Refit and calibrate on prospective shelter data before operational use. A separate randomized reminder test with opt-in donors would measure incremental receipts.

## Funds flow

In deployment, each donor resumes a monthly gift at their shelter's payment-provider checkout. The provider deposits into the shelter's own account and the shelter reconciles a verified webhook. Quiet Renewal models the administrative flow without collecting card data, sending communications, or moving money.

Production integration would require authenticated staff roles, a signed webhook with provider event and pledge identifiers, durable idempotency enforcement, auditable consent and unlinkable test analytics. No payment link or real donor information is needed in the sandbox.
