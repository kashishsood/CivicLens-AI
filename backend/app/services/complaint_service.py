import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from PIL import Image
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from app.config import settings
from app.models.user import User, UserRole
from app.models.complaint import Complaint, ComplaintStatus
from app.models.detection import Detection
from app.models.report import ComplaintReport
from app.models.status_history import StatusHistory
from app.schemas.complaint import ComplaintOut, DetectionOut, ReportOut, StatusHistoryOut
from app.core.logging import logger


def save_upload_file(image_bytes: bytes, filename: str) -> str:
    """Saves raw image bytes to UPLOAD_DIR with unique filename and returns relative path."""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(filename)[1].lower() or ".jpg"
    unique_name = f"{uuid.uuid4().hex}{ext}"
    full_path = os.path.join(settings.UPLOAD_DIR, unique_name)

    with open(full_path, "wb") as f:
        f.write(image_bytes)

    # Return relative URL path e.g. /static/uploads/uuid.jpg
    return f"{settings.STATIC_URL_PREFIX}/{unique_name}"


def save_pil_image(img: Image.Image) -> str:
    """Saves PIL Image to UPLOAD_DIR as JPEG and returns relative path."""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}.jpg"
    full_path = os.path.join(settings.UPLOAD_DIR, unique_name)
    img.save(full_path, format="JPEG", quality=85)
    return f"{settings.STATIC_URL_PREFIX}/{unique_name}"


def format_complaint_dict(complaint: Complaint, db: Session) -> Dict[str, Any]:
    """Formats a SQLAlchemy Complaint object into a clean dictionary matching ComplaintOut schema."""

    reporter_name = complaint.reporter.name if complaint.reporter else None
    assignee_name = complaint.assignee.name if complaint.assignee else None

    detections = [
        {
            "id": d.id,
            "class_name": d.class_name,
            "confidence": d.confidence,
            "bbox": d.bbox,
            "area_ratio": d.area_ratio,
        }
        for d in complaint.detections
    ]

    reports = [
        {
            "id": r.id,
            "reporter_id": r.reporter_id,
            "reporter_name": r.reporter.name if r.reporter else None,
            "image_path": r.image_path,
            "description": r.description,
            "created_at": r.created_at,
        }
        for r in complaint.reports
    ]

    history = [
        {
            "id": h.id,
            "old_status": h.old_status,
            "new_status": h.new_status,
            "changed_by": h.changed_by,
            "changed_by_name": h.changer.name if h.changer else None,
            "note": h.note,
            "created_at": h.created_at,
        }
        for h in complaint.status_history
    ]

    return {
        "id": complaint.id,
        "reporter_id": complaint.reporter_id,
        "reporter_name": reporter_name,
        "issue_type": complaint.issue_type,
        "description": complaint.description,
        "image_path": complaint.image_path,
        "latitude": complaint.latitude,
        "longitude": complaint.longitude,
        "address_text": complaint.address_text,
        "severity_level": complaint.severity_level,
        "severity_score": complaint.severity_score,
        "severity_explanation": complaint.severity_explanation,
        "priority_score": complaint.priority_score,
        "priority_breakdown": complaint.priority_breakdown,
        "status": complaint.status,
        "report_count": complaint.report_count,
        "detection_confidence": complaint.detection_confidence,
        "assigned_to": complaint.assigned_to,
        "assignee_name": assignee_name,
        "resolved_image_path": complaint.resolved_image_path,
        "created_at": complaint.created_at,
        "updated_at": complaint.updated_at,
        "resolved_at": complaint.resolved_at,
        "detections": detections,
        "reports": reports,
        "status_history": history,
    }
