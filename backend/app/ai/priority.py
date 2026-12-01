from typing import Dict, Any, Tuple
from app.config import settings
from app.services.osm_service import get_public_impact_score


def calculate_priority_score(
    severity_score: float,
    issue_type: str,
    report_count: int = 1,
    days_open: float = 0.0,
    lat: float = 37.7749,
    lon: float = -122.4194,
) -> Tuple[float, Dict[str, Any]]:
    """Calculates final priority score (0-100) and component breakdown JSON."""

    # 1. Severity component (0-1)
    sev_comp = min(1.0, max(0.0, severity_score))

    # 2. Public impact component (0-1) via OSM proximity
    public_impact = get_public_impact_score(lat, lon)

    # 3. Frequency component (0-1)
    frequency = min(1.0, float(report_count) / 10.0)

    # 4. Age component (0-1)
    age = min(1.0, max(0.0, float(days_open) / 14.0))

    # 5. Issue urgency constant (0-1)
    urgency = settings.CLASS_URGENCY.get(issue_type, 0.5)

    # Weighted sum formula (0-100 scale)
    weighted_sum = (
        settings.WEIGHT_SEVERITY * sev_comp
        + settings.WEIGHT_PUBLIC_IMPACT * public_impact
        + settings.WEIGHT_FREQUENCY * frequency
        + settings.WEIGHT_AGE * age
        + settings.WEIGHT_URGENCY * urgency
    )

    priority_score = round(min(100.0, max(0.0, weighted_sum * 100.0)), 2)

    breakdown = {
        "priority_score": priority_score,
        "components": {
            "severity": {
                "weight": settings.WEIGHT_SEVERITY,
                "score": round(sev_comp, 4),
                "weighted_points": round(settings.WEIGHT_SEVERITY * sev_comp * 100, 2),
            },
            "public_impact": {
                "weight": settings.WEIGHT_PUBLIC_IMPACT,
                "score": round(public_impact, 4),
                "weighted_points": round(settings.WEIGHT_PUBLIC_IMPACT * public_impact * 100, 2),
            },
            "frequency": {
                "weight": settings.WEIGHT_FREQUENCY,
                "score": round(frequency, 4),
                "report_count": report_count,
                "weighted_points": round(settings.WEIGHT_FREQUENCY * frequency * 100, 2),
            },
            "age": {
                "weight": settings.WEIGHT_AGE,
                "score": round(age, 4),
                "days_open": round(days_open, 1),
                "weighted_points": round(settings.WEIGHT_AGE * age * 100, 2),
            },
            "issue_urgency": {
                "weight": settings.WEIGHT_URGENCY,
                "score": round(urgency, 4),
                "issue_type": issue_type,
                "weighted_points": round(settings.WEIGHT_URGENCY * urgency * 100, 2),
            },
        },
        "summary": (
            f"Priority score {priority_score}/100 driven by Severity ({round(sev_comp*100)}%), "
            f"Public Impact ({round(public_impact*100)}%), and {report_count} user report(s)."
        ),
    }

    return priority_score, breakdown
