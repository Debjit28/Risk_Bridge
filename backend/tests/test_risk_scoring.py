import pytest

from backend.services.risk_scoring import (
    IMPACT_LABELS,
    LIKELIHOOD_LABELS,
    assess_risk,
    calculate_risk_score,
    derive_risk_level,
)


def expected_level(score: int) -> str:
    if score <= 4:
        return "LOW"
    if score <= 9:
        return "MEDIUM"
    if score <= 16:
        return "HIGH"
    return "CRITICAL"


def test_all_25_matrix_cells_are_deterministic() -> None:
    for likelihood in range(1, 6):
        for impact in range(1, 6):
            score, level = assess_risk(likelihood, impact)
            assert score == likelihood * impact
            assert level == expected_level(score)


@pytest.mark.parametrize(
    ("score", "level"),
    [
        (1, "LOW"),
        (4, "LOW"),
        (5, "MEDIUM"),
        (9, "MEDIUM"),
        (10, "HIGH"),
        (16, "HIGH"),
        (17, "CRITICAL"),
        (25, "CRITICAL"),
    ],
)
def test_band_boundaries(score: int, level: str) -> None:
    assert derive_risk_level(score) == level


def test_labels_match_the_documented_rubric() -> None:
    assert LIKELIHOOD_LABELS[1] == "Rare"
    assert LIKELIHOOD_LABELS[4] == "Likely"
    assert LIKELIHOOD_LABELS[5] == "Almost Certain"
    assert IMPACT_LABELS[1] == "Insignificant"
    assert IMPACT_LABELS[3] == "Moderate"
    assert IMPACT_LABELS[5] == "Severe"


def test_invalid_inputs_are_rejected() -> None:
    with pytest.raises(ValueError):
        calculate_risk_score(0, 3)
    with pytest.raises(ValueError):
        calculate_risk_score(3, 6)
    with pytest.raises(ValueError):
        derive_risk_level(0)
    with pytest.raises(ValueError):
        derive_risk_level(26)
