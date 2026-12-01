from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import desc, asc, or_, func
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user, get_current_authority_user
from app.models.user import User, UserRole
from app.models.complaint import Complaint, ComplaintStatus, SeverityLevel
from app.models.detection import Detection
from app.models.status_history import StatusHistory
from app.ai.pipeline import analyze_complaint
from app.ai.duplicates import find_duplicate_complaint, merge_duplicate_report
from app.services.complaint_service import save_upload_file, save_pil_image, format_complaint_dict
from app.schemas.complaint import (
    ComplaintOut,
    ComplaintPreviewOut,
    ComplaintCreateResponse,
    StatusUpdateIn,
    AssignIn,
)
from app.core.logging import logger

router = APIRouter(prefix="/complaints", tags=["Complaints"])


@router.post("/preview", response_model=ComplaintPreviewOut)
async def preview_complaint(
    file: UploadFile = File(...),
):
    """AI preview endpoint without creating a database entry."""
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    try:
        analysis = analyze_complaint(image_bytes=image_bytes, lat=0.0, lon=0.0)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error("AI Analysis failed: %s", str(e))
        raise HTTPException(status_code=500, detail=f"AI pipeline processing error: {str(e)}")

    return ComplaintPreviewOut(
        issue_type=analysis["issue_type"],
        detection_confidence=analysis["detection_confidence"],
        detections=analysis["detections"],
        severity_level=analysis["severity_level"],
        severity_score=analysis["severity_score"],
        severity_explanation=analysis["severity_explanation"],
        priority_score=analysis["priority_score"],
        priority_breakdown=analysis["priority_breakdown"],
    )


@router.post("", response_model=ComplaintCreateResponse, status_code=status.HTTP_201_CREATED)
async def create_complaint(
    file: UploadFile = File(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    description: Optional[str] = Form(None),
    address_text: Optional[str] = Form(None),
    corrected_issue_type: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submits a new complaint or links report if duplicate detected nearby."""
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image is empty")

    # 1. Run AI analysis pipeline
    try:
        analysis = analyze_complaint(image_bytes=image_bytes, lat=latitude, lon=longitude, description=description)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))

    # Allow user override of detected issue_type if provided
    final_issue_type = corrected_issue_type or analysis["issue_type"]

    # 2. Check duplicate detection
    master_duplicate, is_dup, match_reason = find_duplicate_complaint(
        db=db,
        lat=analysis["lat"],
        lon=analysis["lon"],
        issue_type=final_issue_type,
        image_embedding=analysis["image_embedding"],
        image_phash=analysis["image_phash"],
    )

    image_url = save_pil_image(analysis["pil_img"])

    if is_dup and master_duplicate:
        # Merge duplicate into master complaint
        updated_master = merge_duplicate_report(
            db=db,
            master_complaint=master_duplicate,
            reporter_id=current_user.id,
            image_path=image_url,
            description=description or "Duplicate report submitted nearby",
            lat=analysis["lat"],
            lon=analysis["lon"],
        )

        formatted_master = format_complaint_dict(updated_master, db)
        return ComplaintCreateResponse(
            is_duplicate=True,
            message=f"This issue was already reported nearby — your report was added and boosted its priority! ({match_reason})",
            master_complaint_id=updated_master.id,
            complaint=formatted_master,
        )

    # 3. Create new master complaint
    complaint = Complaint(
        reporter_id=current_user.id,
        issue_type=final_issue_type,
        description=description,
        image_path=image_url,
        latitude=analysis['lat'],
        longitude=analysis['lon'],
        address_text=address_text or f"Coordinates: {analysis['lat']:.4f}, {analysis['lon']:.4f}",
        severity_level=analysis["severity_level"],
        severity_score=analysis["severity_score"],
        severity_explanation=analysis["severity_explanation"],
        priority_score=analysis["priority_score"],
        priority_breakdown=analysis["priority_breakdown"],
        status=ComplaintStatus.SUBMITTED.value,
        report_count=1,
        detection_confidence=analysis["detection_confidence"],
        image_embedding=analysis["image_embedding"],
        image_phash=analysis["image_phash"],
    )
    db.add(complaint)
    db.flush()

    # Save bounding box detections
    for det in analysis["detections"]:
        db_det = Detection(
            complaint_id=complaint.id,
            class_name=det["class_name"],
            confidence=det["confidence"],
            bbox=det["bbox"],
            area_ratio=det["area_ratio"],
        )
        db.add(db_det)

    # Initial status history
    history = StatusHistory(
        complaint_id=complaint.id,
        old_status=None,
        new_status=ComplaintStatus.SUBMITTED.value,
        changed_by=current_user.id,
        note="Complaint submitted by citizen.",
    )
    db.add(history)

    db.commit()
    db.refresh(complaint)

    formatted = format_complaint_dict(complaint, db)
    return ComplaintCreateResponse(
        is_duplicate=False,
        message="Complaint submitted successfully! AI analysis complete.",
        master_complaint_id=complaint.id,
        complaint=formatted,
    )


@router.get("", response_model=List[ComplaintOut])
def list_complaints(
    status_filter: Optional[str] = Query(None, alias="status"),
    issue_type_filter: Optional[str] = Query(None, alias="issue_type"),
    severity_filter: Optional[str] = Query(None, alias="severity"),
    search: Optional[str] = Query(None),
    bbox: Optional[str] = Query(None, description="min_lat,min_lon,max_lat,max_lon"),
    sort_by: str = Query("priority", regex="^(priority|created_at)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieves complaints list. Citizens see their own; authorities see all."""
    query = db.query(Complaint)

    # RBAC filtering
    if current_user.role == UserRole.CITIZEN.value:
        query = query.filter(Complaint.reporter_id == current_user.id)

    # Filters
    if status_filter:
        query = query.filter(Complaint.status == status_filter)
    if issue_type_filter:
        query = query.filter(Complaint.issue_type == issue_type_filter)
    if severity_filter:
        query = query.filter(Complaint.severity_level == severity_filter)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Complaint.description.ilike(search_pattern),
                Complaint.address_text.ilike(search_pattern),
                Complaint.issue_type.ilike(search_pattern),
            )
        )

    # Bounding box filter (min_lat, min_lon, max_lat, max_lon)
    if bbox:
        try:
            min_lat, min_lon, max_lat, max_lon = [float(x.strip()) for x in bbox.split(",")]
            query = query.filter(
                Complaint.latitude >= min_lat,
                Complaint.latitude <= max_lat,
                Complaint.longitude >= min_lon,
                Complaint.longitude <= max_lon,
            )
        except Exception:
            pass

    # Sorting
    if sort_by == "priority":
        query = query.order_by(desc(Complaint.priority_score), desc(Complaint.created_at))
    else:
        query = query.order_by(desc(Complaint.created_at))

    # Pagination
    offset = (page - 1) * limit
    complaints = query.offset(offset).limit(limit).all()

    return [format_complaint_dict(c, db) for c in complaints]


@router.get("/{complaint_id}", response_model=ComplaintOut)
def get_complaint_detail(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if current_user.role == UserRole.CITIZEN.value and complaint.reporter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden: You can only view your own complaints")

    return format_complaint_dict(complaint, db)


@router.patch("/{complaint_id}/status", response_model=ComplaintOut)
async def update_complaint_status(
    complaint_id: int,
    status_in: StatusUpdateIn = Depends(),
    resolved_file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_authority_user),
):
    """Authority endpoint to update complaint status and upload optional resolution photo."""
    valid_statuses = {s.value for s in ComplaintStatus}
    if status_in.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{status_in.status}'")

    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    old_status = complaint.status
    complaint.status = status_in.status

    if status_in.status == ComplaintStatus.RESOLVED.value:
        complaint.resolved_at = datetime.now(timezone.utc)
        if resolved_file:
            img_bytes = await resolved_file.read()
            if img_bytes:
                complaint.resolved_image_path = save_upload_file(img_bytes, resolved_file.filename or "resolved.jpg")

    clean_note = status_in.note.strip() if status_in.note else ""
    history = StatusHistory(
        complaint_id=complaint.id,
        old_status=old_status,
        new_status=status_in.status,
        changed_by=current_user.id,
        note=clean_note or f"Status changed from {old_status} to {status_in.status}",
    )
    db.add(history)

    db.commit()
    db.refresh(complaint)

    return format_complaint_dict(complaint, db)


@router.patch("/{complaint_id}/assign", response_model=ComplaintOut)
def assign_complaint(
    complaint_id: int,
    assign_in: AssignIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_authority_user),
):
    """Authority endpoint to assign a complaint to a municipal worker."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    assignee = db.query(User).filter(User.id == assign_in.assigned_to).first()
    if not assignee:
        raise HTTPException(status_code=404, detail="Assignee user not found")
    if assignee.role not in [UserRole.AUTHORITY.value, UserRole.ADMIN.value]:
        raise HTTPException(status_code=400, detail="Assignee must be an authority or admin user")

    old_status = complaint.status
    complaint.assigned_to = assign_in.assigned_to
    if complaint.status in [ComplaintStatus.SUBMITTED.value, ComplaintStatus.VERIFIED.value]:
        complaint.status = ComplaintStatus.ASSIGNED.value

    history = StatusHistory(
        complaint_id=complaint.id,
        old_status=old_status,
        new_status=complaint.status,
        changed_by=current_user.id,
        note=f"Assigned complaint to {assignee.name}",
    )
    db.add(history)

    db.commit()
    db.refresh(complaint)

    return format_complaint_dict(complaint, db)
