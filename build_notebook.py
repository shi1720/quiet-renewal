import json
from pathlib import Path

source = Path("train.py").read_text().split('if __name__ == "__main__":')[0].replace("from pathlib import Path\n", "")
cells = [
    ("markdown", "# Quiet Renewal\n\nA browser model for the risk that an overdue shelter pledge stays unpaid. The training, holdout, and stress cohorts are synthetic and independently seeded. A reminder is permitted only when the donor has opted in. Risk estimates do not measure the effect of reminders."),
    ("code", source + "\nmodel = fit()\n"),
    ("markdown", "## Validation\n\nCompare with the observed training prevalence and a fitted logistic model using days overdue alone. Brier score measures probability error. Top-quartile precision measures the concentration of unpaid renewals in the highest-scored 25%. The cost-aware queue additionally considers pledge amounts. Group results diagnose synthetic billing-channel differences."),
    ("code", 'for cohort, candidates in model["metrics"].items():\n    for name, metrics in candidates.items():\n        print(f"{cohort:>15} {name:>10} | n={metrics[\'rows\']:4} brier={metrics[\'brier\']:.3f} top25={metrics[\'top_quartile_precision\']:.1%} mean={metrics[\'average_prediction\']:.1%} observed={metrics[\'observed_miss_rate\']:.1%}")\nassert model["metrics"]["holdout"]["model"]["brier"] < model["metrics"]["holdout"]["days_only"]["brier"]\n'),
    ("markdown", "## Limitations\n\nA stress cohort raises the underlying likelihood of nonpayment without changing the model. The model underestimates nonpayment under that shift. A real deployment needs shelter-specific calibration, time-separated real billing cohorts, and a controlled reminder evaluation. Modeling amount-weighted collection risk is distinct from measuring incremental recoveries. The browser uses the same feature scaling and embedded coefficients."),
    ("code", 'print("Browser coefficient order: intercept,", ", ".join(model["features"]))\nprint(model["coefficients"])\n'),
]
notebook = {
    "cells": [
        {"cell_type": kind, "id": f"quiet-{i}", "metadata": {}, "source": body.splitlines(keepends=True),
         **({"outputs": [], "execution_count": None} if kind == "code" else {})}
        for i, (kind, body) in enumerate(cells)
    ],
    "metadata": {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "version": "3.11"},
    },
    "nbformat": 4,
    "nbformat_minor": 5,
}
Path("quiet-renewal.ipynb").write_text(json.dumps(notebook, indent=2) + "\n")
namespace = {}
for i, cell in enumerate(notebook["cells"]):
    if cell["cell_type"] == "code":
        exec(compile("".join(cell["source"]), f"<cell {i}>", "exec"), namespace)
assert namespace["model"] == json.loads(Path("site/model-data.js").read_text().removeprefix("export const model = ").strip().removesuffix(";"))
