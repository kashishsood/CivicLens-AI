from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DetectionOut(BaseModel):
    id: Optional[int] = None
    class_name: str
    confidence: float
    bbox: List[float]
    area_ratio: float

    class Config:
        from_attributes = True


class ReportOut(BaseModel):
    id: int
    reporter_id: int
    reporter_name: Optional[str] = None
    image_path: Optional[str] = None
    description: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class StatusHistoryOut(BaseModel):
    id: int
    old_status: Optional[str] = None
    new_status: str
    changed_by: int
    changed_by_name: Optional[str] = None
    note: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ComplaintPreviewOut(BaseModel):
    issue_type: str
    detection_confidence: float
    detections: List[DetectionOut]
    severity_level: str
    severity_score: float
    severity_explanation: str
    priority_score: float
    priority_breakdown: Dict[str, Any]


class ComplaintCreateResponse(BaseModel):
    is_duplicate: bool
    message: str
    master_complaint_id: int
    complaint: Dict[str, Any]


class ComplaintOut(BaseModel):
    id: int
    reporter_id: int
    reporter_name: Optional[str] = None
    issue_type: str
    description: Optional[str] = None
    image_path: str
    latitude: float
    longitude: float
    address_text: Optional[str] = None
    severity_level: str
    severity_score: float
    severity_explanation: Optional[str] = None
    priority_score: float
    priority_breakdown: Optional[Dict[str, Any]] = None
    status: str
    report_count: int
    detection_confidence: float
    assigned_to: Optional[int] = None
    assignee_name: Optional[str] = None
    resolved_image_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

    detections: List[DetectionOut] = []
    reports: List[ReportOut] = []
    status_history: List[StatusHistoryOut] = []

    class Config:
        from_attributes = True


class StatusUpdateIn(BaseModel):
    status: str
    note: Optional[str] = None


class AssignIn(BaseModel):
    assigned_to: int
