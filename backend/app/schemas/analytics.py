from typing import Dict, List, Optional
from pydantic import BaseModel


class SummaryAnalyticsOut(BaseModel):
    total_complaints: int
    open_complaints: int
    critical_complaints: int
    resolved_this_week: int
    avg_resolution_hours: float
    duplicates_prevented: int
    by_status: Dict[str, int]
    by_issue_type: Dict[str, int]
    by_severity: Dict[str, int]


class HeatmapPointOut(BaseModel):
    id: int
    lat: float
    lon: float
    priority_score: float
    severity_level: str
    issue_type: str


class TrendPointOut(BaseModel):
    date: str
    created_count: int
    resolved_count: int


class AnalyticsTrendsOut(BaseModel):
    trends: List[TrendPointOut]
