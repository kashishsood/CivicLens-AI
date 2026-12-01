from typing import Any, Dict, List, Tuple
from app.config import settings
from app.models.complaint import SeverityLevel


def calculate_severity(
    issue_type: str,
    confidence: float,
    detections: List[Dict[str, Any]],
) -> Tuple[str, float, str]:
    """Calculates severity level, severity score [0, 1], and a plain-language explanation string."""
    if issue_type == "unverified" or not detections:
        return (
            SeverityLevel.LOW.value,
            0.15,
            "Issue flagged as unverified for manual inspector review (no prominent objects auto-detected).",
        )

    primary_detections = [d for d in detections if d.get("class_name") == issue_type]
    if not primary_detections:
        primary_detections = detections

    # 1. Damage area ratio sum (capped at 1.0)
    total_area_ratio = min(1.0, sum(d.get("area_ratio", 0.0) for d in primary_detections))

    # 2. Instance count normalized (cap at 5 instances = 1.0)
    instance_count = len(primary_detections)
    norm_count = min(1.0, instance_count / 5.0)

    # 3. Model confidence
    conf = min(1.0, max(0.0, confidence))

    # 4. Class base risk
    base_risk = settings.CLASS_BASE_RISK.get(issue_type, 0.50)

    # Weighted severity formula
    score = (
        settings.SEVERITY_WEIGHT_AREA * total_area_ratio
        + settings.SEVERITY_WEIGHT_INSTANCES * norm_count
        + settings.SEVERITY_WEIGHT_CONFIDENCE * conf
        + settings.SEVERITY_WEIGHT_RISK * base_risk
    )
    score = round(min(1.0, max(0.0, score)), 4)

    # Map to severity level
    if score >= 0.75:
        level = SeverityLevel.CRITICAL.value
    elif score >= 0.50:
        level = SeverityLevel.HIGH.value
    elif score >= 0.25:
        level = SeverityLevel.MEDIUM.value
    else:
        level = SeverityLevel.LOW.value

    # Build human-readable explanation string
    area_pct = round(total_area_ratio * 100, 1)
    readable_type = issue_type.replace("_", " ").title()
    instance_str = f"{instance_count} instance" if instance_count == 1 else f"{instance_count} instances"

    explanation = (
        f"{readable_type} issue identified covering ~{area_pct}% of image frame across {instance_str} "
        f"with {round(conf * 100)}% detection confidence (base hazard risk: {base_risk})."
    )

    return level, score, explanation
