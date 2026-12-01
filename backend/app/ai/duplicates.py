from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple, List, Dict, Any
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.models.complaint import Complaint, ComplaintStatus
from app.models.report import ComplaintReport
from app.ai.embeddings import compute_embedding_similarity, compute_phash_distance
from app.ai.priority import calculate_priority_score
from app.core.logging import logger


def find_duplicate_complaint(
    db: Session,
    lat: float,
    lon: float,
    issue_type: str,
    image_embedding: List[float],
    image_phash: str,
) -> Tuple[Optional[Complaint], bool, str]:
    """Two-stage duplicate detection:
    1. Spatial PostGIS ST_DWithin filter (<= 50m, same issue_type, active status, last 30 days)
    2. Visual filter comparing ResNet embeddings (cosine >= 0.80) or pHash distance (<= 10)
    Returns (master_complaint, is_duplicate, match_reason).
    """
    cutoff_date = datetime.now(timezone.utc) - timedelta(days=30)
    
    from app.core.geo import get_bounding_box, haversine_distance
    min_lat, max_lat, min_lon, max_lon = get_bounding_box(lat, lon, settings.DUPLICATE_RADIUS_M)

    # Initial fast filter via bounding box
    bounding_box_candidates = (
        db.query(Complaint)
        .filter(
            Complaint.issue_type == issue_type,
            Complaint.status.notin_([ComplaintStatus.RESOLVED.value, ComplaintStatus.REJECTED.value]),
            Complaint.created_at >= cutoff_date,
            Complaint.latitude >= min_lat,
            Complaint.latitude <= max_lat,
            Complaint.longitude >= min_lon,
            Complaint.longitude <= max_lon,
        )
        .all()
    )

    # Refine filter using Haversine calculation
    spatial_candidates = []
    for c in bounding_box_candidates:
        if haversine_distance(c.latitude, c.longitude, lat, lon) <= settings.DUPLICATE_RADIUS_M:
            spatial_candidates.append(c)

    if not spatial_candidates:
        return None, False, ""

    logger.info("Found %d spatial duplicate candidates within %.0fm", len(spatial_candidates), settings.DUPLICATE_RADIUS_M)

    probable_match: Optional[Complaint] = None

    for candidate in spatial_candidates:
        # Check visual similarity
        cosine_sim = 0.0
        phash_dist = 999

        if candidate.image_embedding and image_embedding:
            cosine_sim = compute_embedding_similarity(image_embedding, candidate.image_embedding)

        if candidate.image_phash and image_phash:
            phash_dist = compute_phash_distance(image_phash, candidate.image_phash)

        logger.info(
            "Candidate complaint #%d visual check: Similarity=%.3f, pHash dist=%d",
            candidate.id,
            cosine_sim,
            phash_dist,
        )

        if cosine_sim >= settings.COSINE_SIMILARITY_THRESHOLD or phash_dist <= settings.PHASH_DISTANCE_THRESHOLD:
            reason = f"Visual match (Sim: {cosine_sim:.2f}, pHash: {phash_dist})"
            return candidate, True, reason

        # Check proximity threshold for probable duplicate (< 15m)
        distance_meters = haversine_distance(candidate.latitude, candidate.longitude, lat, lon)
        if distance_meters <= settings.SIMILAR_RADIUS_M:
            probable_match = candidate

    if probable_match:
        reason = f"Probable duplicate match within {settings.SIMILAR_RADIUS_M}m with matching issue type"
        return probable_match, True, reason

    return None, False, ""


def merge_duplicate_report(
    db: Session,
    master_complaint: Complaint,
    reporter_id: int,
    image_path: str,
    description: str,
    lat: float,
    lon: float,
) -> Complaint:
    """Merges a duplicate submission into the master complaint by:
    1. Adding a ComplaintReport row
    2. Incrementing report_count
    3. Recomputing priority_score
    """
    report = ComplaintReport(
        complaint_id=master_complaint.id,
        reporter_id=reporter_id,
        image_path=image_path,
        description=description,
    )
    db.add(report)

    master_complaint.report_count += 1
    
    # Calculate days open
    days_open = 0.0
    if master_complaint.created_at:
        now = datetime.now(timezone.utc)
        created = master_complaint.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        days_open = (now - created).total_seconds() / 86400.0

    # Recompute priority score
    new_priority, breakdown = calculate_priority_score(
        severity_score=master_complaint.severity_score,
        issue_type=master_complaint.issue_type,
        report_count=master_complaint.report_count,
        days_open=days_open,
        lat=lat,
        lon=lon,
    )

    master_complaint.priority_score = new_priority
    master_complaint.priority_breakdown = breakdown
    db.commit()
    db.refresh(master_complaint)

    logger.info(
        "Merged duplicate report into complaint #%d. Increased report count to %d, new priority score: %.2f",
        master_complaint.id,
        master_complaint.report_count,
        master_complaint.priority_score,
    )

    return master_complaint
