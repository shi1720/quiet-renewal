# Quiet Renewal

Quiet Renewal helps animal shelters recover interrupted monthly pledges. Staff can see which overdue pledges are most likely to remain unpaid, simulate a consented service reminder, and reconcile a provider receipt. Judges can add a fictional pledge and complete a donor checkout in the browser to see the receipt settle it.

## Who pays and where the money goes

Existing donors restart their recurring gift at the shelter’s verified payment checkout. The shelter is the payee, and the provider deposits the gift into that shelter’s existing account. A billing status message helps donors who intended to keep supporting care but had a failed renewal. The demo only uses fictional pledge references, marks reminders as simulated, and never collects payment details.

Eligibility to receive a reminder depends on consent and on whether a reminder is already recorded. Staff can remove consent at any time. In a deployment, confirmed billing events would come from a signed provider webhook. The sandbox checks amounts and prevents a receipt reference from settling two pledges. The static build does not send messages, take donations, store donor data, or implement a production webhook.

## Model and validation

A four-feature logistic model estimates the chance that an already overdue pledge remains unpaid during the billing cycle. The signals are days overdue, declined billing, previous misses, and completed renewals. The queue ranks eligible reminders by the expected shortfall from each pledge amount. It uses no donor demographics.

The notebook trains on 3,000 synthetic records and tests on a separate 1,800-record synthetic cohort. Brier score was **0.207** versus **0.243** for a fitted days-overdue model and **0.250** for a constant baseline. The highest-risk quartile contained 77.1% unpaid renewals, versus 59.3% for days overdue and 51.6% for the prevalence baseline. In a separate stress cohort with higher nonpayment, mean predicted risk was 49.5% while measured nonpayment was 62.7%. Real-world calibration, reminder lift, and incremental revenue remain unmeasured.

The next operational test would calibrate on a time-separated sample of a shelter’s billing history and compare actual collections between opt-in donors randomly assigned to a single service reminder and a no-reminder holdout. Reports would use aggregate outcomes and would exclude donor identifiers.

## Unit economics

The working sandbox uses static files and browser-side inference. At an assumed 1,000 monthly visitors, two uncached loads each, and 30 KB transferred per load, traffic is under 60 MB per month. The sandbox has no per-inference API charge. A free static-host plan would cover the modeled demo traffic if the plan permits this use. Production payment, message and backend charges vary by provider and are outside that hosting estimate.

An illustrative 1,000 active pledges × 10% overdue × 60% opt-in × 5 percentage points incremental recovery × RM40 would bring in **RM120 gross per month** before payment fees and any messaging cost. Those assumptions describe a break-even scenario to test. They are not results from donors.
