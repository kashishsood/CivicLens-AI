from app.ai.severity import calculate_severity
from app.models.complaint import SeverityLevel


def test_severity_calculation_critical():
    detections = [
        {"class_name": "pothole", "confidence": 0.95, "bbox": [0, 0, 400, 300], "area_ratio": 0.35},
        {"class_name": "pothole", "confidence": 0.90, "bbox": [50, 50, 200, 200], "area_ratio": 0.20},
        {"class_name": "pothole", "confidence": 0.88, "bbox": [100, 100, 250, 250], "area_ratio": 0.15},
    ]

    level, score, explanation = calculate_severity("pothole", 0.92, detections)

    assert level in [SeverityLevel.HIGH.value, SeverityLevel.CRITICAL.value]
    assert score >= 0.50
    assert "Pothole" in explanation
    assert "3 instances" in explanation


def test_severity_unverified_fallback():
    level, score, explanation = calculate_severity("unverified", 0.0, [])
    assert level == SeverityLevel.LOW.value
    assert score <= 0.25
    assert "unverified" in explanation
