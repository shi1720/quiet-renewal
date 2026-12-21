export const model = {
  "version": 1,
  "seed": 217,
  "features": [
    "declined",
    "days_late",
    "prior_misses",
    "renewals_completed"
  ],
  "coefficients": [
    -1.0271532368,
    1.1321626368,
    1.0542887072,
    1.0035961506,
    -0.7866207435
  ],
  "metrics": {
    "holdout": {
      "model": {
        "rows": 1800,
        "observed_miss_rate": 0.4861111111111111,
        "average_prediction": 0.5022198175655352,
        "brier": 0.2073789417364683,
        "top_quartile_precision": 0.7711111111111111
      },
      "constant": {
        "rows": 1800,
        "observed_miss_rate": 0.4861111111111111,
        "average_prediction": 0.48833333333333334,
        "brier": 0.24981203703703705,
        "top_quartile_precision": 0.5155555555555555
      },
      "days_only": {
        "rows": 1800,
        "observed_miss_rate": 0.4861111111111111,
        "average_prediction": 0.49455246270916625,
        "brier": 0.24299387047356405,
        "top_quartile_precision": 0.5933333333333334
      }
    },
    "stress": {
      "model": {
        "rows": 1800,
        "observed_miss_rate": 0.6272222222222222,
        "average_prediction": 0.4954983594223787,
        "brier": 0.21185330295929516,
        "top_quartile_precision": 0.8844444444444445
      },
      "constant": {
        "rows": 1800,
        "observed_miss_rate": 0.6272222222222222,
        "average_prediction": 0.48833333333333334,
        "brier": 0.25310462962962965,
        "top_quartile_precision": 0.6555555555555556
      },
      "days_only": {
        "rows": 1800,
        "observed_miss_rate": 0.6272222222222222,
        "average_prediction": 0.4919781793795565,
        "brier": 0.24200315543683726,
        "top_quartile_precision": 0.7422222222222222
      }
    },
    "holdout_card": {
      "model": {
        "rows": 622,
        "observed_miss_rate": 0.44855305466237944,
        "average_prediction": 0.5099604515762848,
        "brier": 0.20857443803576428,
        "top_quartile_precision": 0.7564102564102564
      }
    },
    "holdout_wallet": {
      "model": {
        "rows": 596,
        "observed_miss_rate": 0.4597315436241611,
        "average_prediction": 0.4958869988760764,
        "brier": 0.21378788064492138,
        "top_quartile_precision": 0.7114093959731543
      }
    },
    "holdout_bank": {
      "model": {
        "rows": 582,
        "observed_miss_rate": 0.5532646048109966,
        "average_prediction": 0.5004323357514996,
        "brier": 0.1995381749192859,
        "top_quartile_precision": 0.863013698630137
      }
    }
  }
};
