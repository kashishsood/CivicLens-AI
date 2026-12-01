from datetime import datetime, timedelta, timezone
from typing import List, Dict
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_authority_user
from app.models.user import User
from app.models.complaint import Complaint, ComplaintStatus, SeverityLevel
from app.models.report import ComplaintReport
from app.schemas.analytics import SummaryAnalyticsOut, HeatmapPointOut, AnalyticsTrendsOut, TrendPointOut

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/summary", response_model=SummaryAnalyticsOut)
def get_analytics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_authority_user),
):
    total_complaints = db.query(Complaint).count()

    open_complaints = (
        db.query(Complaint)
        .filter(Complaint.status.notin_([ComplaintStatus.RESOLVED.value, ComplaintStatus.REJECTED.value]))
        .count()
    )

    critical_complaints = (
        db.query(Complaint)
        .filter(
            Complaint.severity_level == SeverityLevel.CRITICAL.value,
            Complaint.status.notin_([ComplaintStatus.RESOLVED.value, ComplaintStatus.REJECTED.value]),
        )
        .count()
    )

    one_week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    resolved_this_week = (
        db.query(Complaint)
        .filter(
            Complaint.status == ComplaintStatus.RESOLVED.value,
            Complaint.resolved_at >= one_week_ago,
        )
        .count()
    )

    # Calculate average resolution time in hours
    resolved_complaints = (
        db.query(Complaint)
        .filter(
            Complaint.status == ComplaintStatus.RESOLVED.value,
            Complaint.resolved_at.isnot(None),
        )
        .all()
    )

    total_hours = 0.0
    for c in resolved_complaints:
        if c.resolved_at and c.created_at:
            created = c.created_at.replace(tzinfo=timezone.utc) if c.created_at.tzinfo is None else c.created_at
            resolved = c.resolved_at.replace(tzinfo=timezone.utc) if c.resolved_at.tzinfo is None else c.resolved_at
            diff = (resolved - created).total_seconds() / 3600.0
            total_hours += max(0.0, diff)

    avg_resolution_hours = round(total_hours / len(resolved_complaints), 1) if resolved_complaints else 0.0

    # Duplicates prevented = total reports recorded in complaint_reports
    duplicates_prevented = db.query(ComplaintReport).count()

    # Breakdown by status
    status_counts = dict(
        db.query(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status).all()
    )

    # Breakdown by issue_type
    type_counts = dict(
        db.query(Complaint.issue_type, func.count(Complaint.id)).group_by(Complaint.issue_type).all()
    )

    # Breakdown by severity
    severity_counts = dict(
        db.query(Complaint.severity_level, func.count(Complaint.id)).group_by(Complaint.severity_level).all()
    )

    return SummaryAnalyticsOut(
        total_complaints=total_complaints,
        open_complaints=open_complaints,
        critical_complaints=critical_complaints,
        resolved_this_week=resolved_this_week,
        avg_resolution_hours=avg_resolution_hours,
        duplicates_prevented=duplicates_prevented,
        by_status=status_counts,
        by_issue_type=type_counts,
        by_severity=severity_counts,
    )


@router.get("/heatmap", response_model=List[HeatmapPointOut])
def get_complaints_heatmap(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_authority_user),
):
    """Returns geospatial points weighted by priority score for heatmap rendering."""
    complaints = db.query(Complaint).all()
    points = []

    for c in complaints:
        lat, lon = c.latitude, c.longitude
        points.append(
            HeatmapPointOut(
                id=c.id,
                lat=lat,
                lon=lon,
                priority_score=c.priority_score,
                severity_level=c.severity_level,
                issue_type=c.issue_type,
            )
        )

    return points


@router.get("/trends", response_model=AnalyticsTrendsOut)
def get_complaints_trends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_authority_user),
):
    """Returns complaints created vs resolved count per day for the last 14 days."""
    today = datetime.now(timezone.utc).date()
    trends = []

    for i in range(13, -1, -1):
        target_date = today - timedelta(days=i)
        next_date = target_date + timedelta(days=1)

        start_dt = datetime.combine(target_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        end_dt = datetime.combine(next_date, datetime.min.time()).replace(tzinfo=timezone.utc)

        created_cnt = (
            db.query(Complaint)
            .filter(Complaint.created_at >= start_dt, Complaint.created_at < end_dt)
            .count()
        )

        resolved_cnt = (
            db.query(Complaint)
            .filter(
                Complaint.status == ComplaintStatus.RESOLVED.value,
                Complaint.resolved_at >= start_dt,
                Complaint.resolved_at < end_dt,
            )
            .count()
        )

        trends.append(
            TrendPointOut(
                date=target_date.strftime("%b %d"),
                created_count=created_cnt,
                resolved_count=resolved_cnt,
            )
        )

    return AnalyticsTrendsOut(trends=trends)
