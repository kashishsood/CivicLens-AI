from app.ai.priority import calculate_priority_score


def test_priority_score_calculation():
    score, breakdown = calculate_priority_score(
        severity_score=0.85,
        issue_type="drainage_issue",
        report_count=5,
        days_open=7.0,
        lat=37.7749,
        lon=-122.4194,
    )

    assert 0.0 <= score <= 100.0
    assert "components" in breakdown
    assert breakdown["components"]["severity"]["score"] == 0.85
    assert breakdown["components"]["frequency"]["report_count"] == 5
    assert "summary" in breakdown
