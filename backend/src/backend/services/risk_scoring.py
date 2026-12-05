"""Deterministic 5x5 qualitative risk methodology.

Likelihood and impact are analyst-assessed on a 1-5 scale. The backend owns
the calculation: risk_score = likelihood * impact, and the level is derived
from the documented bands. No AI or client input is used for either value.
"""

LIKELIHOOD_LABELS = {
    1: "Rare",
    2: "Unlikely",
    3: "Possible",
    4: "Likely",
    5: "Almost Certain",
}

IMPACT_LABELS = {
    1: "Insignificant",
    2: "Minor",
    3: "Moderate",
    4: "Major",
    5: "Severe",
}

RISK_BANDS = (
    (4, "LOW"),
    (9, "MEDIUM"),
    (16, "HIGH"),
    (25, "CRITICAL"),
)


def calculate_risk_score(likelihood: int, impact: int) -> int:
    if likelihood not in LIKELIHOOD_LABELS or impact not in IMPACT_LABELS:
        raise ValueError("Likelihood and impact must be between 1 and 5")
    return likelihood * impact


def derive_risk_level(score: int) -> str:
    if not 1 <= score <= 25:
        raise ValueError("Risk score must be between 1 and 25")
    for ceiling, level in RISK_BANDS:
        if score <= ceiling:
            return level
    raise ValueError("Risk score must be between 1 and 25")


def assess_risk(likelihood: int, impact: int) -> tuple[int, str]:
    score = calculate_risk_score(likelihood, impact)
    return score, derive_risk_level(score)
