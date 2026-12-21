"""Train and evaluate an explainable logistic model using synthetic renewal events."""

import json
import math
import random
from pathlib import Path
from statistics import mean

FEATURES = ["declined", "days_late", "prior_misses", "renewals_completed"]
COHORTS = {"card": -0.25, "wallet": 0.12, "bank": 0.5}


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def generate(seed, count, stress=0.0):
    rng = random.Random(seed)
    for _ in range(count):
        channel = rng.choice(list(COHORTS))
        declined = int(rng.random() < 0.37)
        days = rng.randint(1, 21)
        renewals = rng.randint(0, 18)
        misses = rng.randint(0, min(renewals, 4))
        features = (declined, days / 21, misses / 4, renewals / 18)
        # Each record represents a distinct simulated donor. The variables describe
        # billing events only. The random completion is sampled once per record.
        log_odds = (
            -1.5 + 1.3 * declined + 1.4 * days / 21
            + 1.6 * misses / 4 - 1.3 * renewals / 18
            + COHORTS[channel] + stress + 0.5 * (days > 12 and declined)
        )
        yield features, int(rng.random() < sigmoid(log_odds)), channel


def predict(coefficients, features):
    return sigmoid(coefficients[0] + sum(w * x for w, x in zip(coefficients[1:], features)))


def train(rows):
    coefficients = [0.0] * (1 + len(rows[0][0]))
    for _ in range(220):
        gradient = [0.0] * len(coefficients)
        for features, outcome, _ in rows:
            residual = predict(coefficients, features) - outcome
            for i, value in enumerate((1, *features)):
                gradient[i] += residual * value
        for i, value in enumerate(gradient):
            penalty = 0.006 * coefficients[i] if i else 0
            coefficients[i] -= 1.2 * (value / len(rows) + penalty)
    return [round(w, 10) for w in coefficients]


def metrics(rows, score):
    scored = [(score(x), y) for x, y, _ in rows]
    cutoff = math.ceil(0.25 * len(scored))
    priority = sorted(scored, key=lambda row: row[0], reverse=True)[:cutoff]
    return {
        "rows": len(scored),
        "observed_miss_rate": mean(y for _, y in scored),
        "average_prediction": mean(p for p, _ in scored),
        "brier": mean((p - y) ** 2 for p, y in scored),
        "top_quartile_precision": mean(y for _, y in priority),
    }


def fit():
    training = list(generate(217, 3000))
    coefficients = train(training)
    prior = mean(y for _, y, _ in training)
    days_only = train([((x[1],), y, channel) for x, y, channel in training])
    # Unseen independent cohorts with separate seeds. The stress cohort simulates
    # a platform-wide shock affecting all renewals, plus ordinary channel variance.
    holdout = list(generate(882, 1800))
    stressed = list(generate(456, 1800, stress=0.7))
    scores = {
        cohort: {
            "model": metrics(rows, lambda x: predict(coefficients, x)),
            "constant": metrics(rows, lambda _: prior),
            "days_only": metrics(rows, lambda x: predict(days_only, (x[1],))),
        }
        for cohort, rows in {"holdout": holdout, "stress": stressed}.items()
    }
    for channel in COHORTS:
        scores[f"holdout_{channel}"] = {
            "model": metrics(
                [row for row in holdout if row[2] == channel],
                lambda x: predict(coefficients, x),
            )
        }
    return {
        "version": 1,
        "seed": 217,
        "features": FEATURES,
        "coefficients": coefficients,
        "metrics": scores,
    }


if __name__ == "__main__":
    model = fit()
    path = Path("site/model-data.js")
    path.parent.mkdir(exist_ok=True)
    path.write_text("export const model = " + json.dumps(model, indent=2) + ";\n")
    print(json.dumps(model["metrics"], indent=2))
