import os
import random
import math
from datetime import datetime, timedelta, timezone
from PIL import Image, ImageDraw, ImageFont
from sqlalchemy.orm import Session

from app.config import settings
from app.db import SessionLocal, init_db
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.models.complaint import Complaint, ComplaintStatus, SeverityLevel
from app.models.detection import Detection
from app.models.report import ComplaintReport
from app.models.status_history import StatusHistory
from app.ai.severity import calculate_severity
from app.ai.priority import calculate_priority_score
from app.ai.embeddings import embedding_extractor
from app.services.complaint_service import save_pil_image
from app.core.logging import logger


def generate_seed_images() -> dict:
    """Generates synthetic high-quality seed image files for each issue type."""
    os.makedirs("seed_images", exist_ok=True)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    issue_styles = {
        "pothole": ((110, 90, 85), "POTHOLE HAZARD - DEEP ASPHALT CAVITY"),
        "road_crack": ((140, 135, 130), "ROAD SURFACE CRACKING - FRACTURED PAVEMENT"),
        "garbage": ((85, 120, 95), "ACCUMULATED SOLID WASTE & TRASH DUMP"),
        "damaged_streetlight": ((50, 60, 90), "BROKEN STREETLIGHT FIXTURE & EXPOSED WIRING"),
        "drainage_issue": ((60, 100, 130), "BLOCKED STORM DRAIN & WATERLOGGING"),
        "unverified": ((120, 120, 120), "CIVIC INFRASTRUCTURE INSPECTION SITE"),
    }

    generated_paths = {}
    for issue_type, (bg_color, title) in issue_styles.items():
        img = Image.new("RGB", (800, 600), color=bg_color)
        draw = ImageDraw.Draw(img)

        # Draw grid lines to simulate real photographic structure
        for x in range(0, 800, 40):
            draw.line([(x, 0), (x, 600)], fill=(bg_color[0] + 15, bg_color[1] + 15, bg_color[2] + 15), width=1)
        for y in range(0, 600, 40):
            draw.line([(0, y), (800, y)], fill=(bg_color[0] + 15, bg_color[1] + 15, bg_color[2] + 15), width=1)

        # Draw simulated issue object / damage zone
        draw.ellipse([200, 180, 600, 420], fill=(bg_color[0] - 30, bg_color[1] - 30, bg_color[2] - 30), outline=(230, 80, 60), width=4)
        draw.text((220, 280), title, fill=(255, 255, 255))
        draw.text((220, 310), f"CIVICLENS AI SAMPLE DATA | TYPE: {issue_type.upper()}", fill=(220, 220, 220))

        file_path = f"seed_images/{issue_type}.jpg"
        img.save(file_path, format="JPEG")

        # Copy into upload dir
        upload_rel_path = save_pil_image(img)
        generated_paths[issue_type] = (img, upload_rel_path)

    return generated_paths


DEFAULT_STAFF_USERS = [
    ("Municipal Administrator", "admin@civiclens.gov", "admin123", UserRole.ADMIN.value),
    ("Officer Sarah Jenkins (Public Works)", "officer1@civiclens.gov", "officer123", UserRole.AUTHORITY.value),
    ("Inspector Marcus Vance (Roads & Transit)", "officer2@civiclens.gov", "officer123", UserRole.AUTHORITY.value),
]


def ensure_default_staff_users(db: Session) -> list[User]:
    """Idempotently ensures default admin and authority accounts exist without modifying existing users."""
    created = []
    for name, email, pwd, role in DEFAULT_STAFF_USERS:
        existing = db.query(User).filter(User.email == email.lower()).first()
        if not existing:
            user = User(
                name=name,
                email=email.lower(),
                password_hash=get_password_hash(pwd),
                role=role,
            )
            db.add(user)
            created.append(user)
    if created:
        db.commit()
        for user in created:
            db.refresh(user)
        logger.info("Created %d default authority/admin account(s).", len(created))
    return created


def seed_database():
    logger.info("Starting CivicLens AI database seed process...")
    init_db()

    db: Session = SessionLocal()

    try:
        ensure_default_staff_users(db)

        # Check if complaints or demo citizens already seeded
        if db.query(Complaint).count() > 0 or db.query(User).filter(User.role == UserRole.CITIZEN.value).count() > 0:
            logger.info("Database already seeded. Skipping...")
            return

        # 1. Create Demo Citizen Users (staff already ensured above)
        users_data = [
            ("David Miller", "citizen1@example.com", "citizen123", UserRole.CITIZEN.value),
            ("Elena Rostova", "citizen2@example.com", "citizen123", UserRole.CITIZEN.value),
            ("Aarav Patel", "citizen3@example.com", "citizen123", UserRole.CITIZEN.value),
        ]

        citizen_users = []
        for name, email, pwd, role in users_data:
            existing = db.query(User).filter(User.email == email.lower()).first()
            if existing:
                citizen_users.append(existing)
                continue
            user = User(
                name=name,
                email=email.lower(),
                password_hash=get_password_hash(pwd),
                role=role,
            )
            db.add(user)
            citizen_users.append(user)

        db.flush()

        authority_users = (
            db.query(User)
            .filter(User.role == UserRole.AUTHORITY.value)
            .order_by(User.id)
            .all()
        )

        logger.info("Seeded primary citizen & staff users.")

        # 2. Generate Seed Images & Pre-extract embeddings
        image_assets = generate_seed_images()

        # 3. Create 65 Complaints around city center
        base_lat = settings.CITY_CENTER_LAT
        base_lon = settings.CITY_CENTER_LON

        issue_types = ["pothole", "road_crack", "garbage", "damaged_streetlight", "drainage_issue"]
        statuses = [
            ComplaintStatus.SUBMITTED.value,
            ComplaintStatus.VERIFIED.value,
            ComplaintStatus.ASSIGNED.value,
            ComplaintStatus.IN_PROGRESS.value,
            ComplaintStatus.RESOLVED.value,
        ]

        descriptions = {
            "pothole": [
                "Deep 6-inch pothole in the middle lane causing dangerous tire blowout risk for commuters.",
                "Hazardous pothole expanding near crosswalk following recent rainstorm.",
                "Sunken asphalt creating severe impact when vehicles brake.",
            ],
            "road_crack": [
                "Extensive longitudinal pavement cracking extending across multiple lanes.",
                "Severe surface deterioration and web cracking near the bus stop curb.",
            ],
            "garbage": [
                "Overflowing municipal bin with widespread litter scattering onto sidewalk and roadway.",
                "Illegal dumping of furniture and construction debris blocking pedestrian access.",
            ],
            "damaged_streetlight": [
                "Streetlight pole leaning dangerously with exposed electrical wiring at base.",
                "Streetlight out completely at dark intersection, creating severe pedestrian safety hazard.",
            ],
            "drainage_issue": [
                "Clogged storm drain inlet flooding intersection with 4 inches of standing water.",
                "Open manhole drain cover missing near school pathway.",
            ],
        }

        addresses = [
            "101 Market Street & 2nd Ave",
            "450 Mission District Boulevard",
            "780 Valencia Street, Suite A",
            "1200 Van Ness Avenue",
            "350 Geary Street Crossing",
            "890 Embarcadero Plaza",
            "210 Castro Street Park Side",
            "540 Lombard Street Foot",
            "1600 Howard Street",
            "405 Bay Street Marina Area",
        ]

        complaints_created = 0
        now = datetime.now(timezone.utc)

        for i in range(1, 66):
            # Pick random issue type
            itype = issue_types[(i - 1) % len(issue_types)]
            pil_img, img_url = image_assets[itype]

            # Generate synthetic bounding boxes
            det_conf = round(random.uniform(0.72, 0.96), 2)
            area_r = round(random.uniform(0.08, 0.35), 3)

            x1, y1 = random.randint(100, 300), random.randint(100, 250)
            x2, y2 = x1 + random.randint(150, 350), y1 + random.randint(150, 250)

            detections_data = [
                {
                    "class_name": itype,
                    "confidence": det_conf,
                    "bbox": [x1, y1, x2, y2],
                    "area_ratio": area_r,
                }
            ]

            # Add a 2nd detection for some complaints
            if i % 3 == 0:
                detections_data.append({
                    "class_name": itype,
                    "confidence": round(det_conf - 0.05, 2),
                    "bbox": [x1 + 30, y1 + 30, x2 + 30, y2 + 30],
                    "area_ratio": round(area_r * 0.7, 3),
                })

            # Calculate severity
            sev_level, sev_score, sev_exp = calculate_severity(itype, det_conf, detections_data)

            # Random GPS offset within ~3km
            lat_offset = (random.random() - 0.5) * 0.04
            lon_offset = (random.random() - 0.5) * 0.04
            c_lat = base_lat + lat_offset
            c_lon = base_lon + lon_offset

            # Random status
            c_status = statuses[(i - 1) % len(statuses)]
            days_open = random.randint(0, 20)
            created_at = now - timedelta(days=days_open, hours=random.randint(1, 12))

            # Reporter assignment
            reporter = citizen_users[i % len(citizen_users)]
            assignee = authority_users[i % len(authority_users)] if c_status in [ComplaintStatus.ASSIGNED.value, ComplaintStatus.IN_PROGRESS.value, ComplaintStatus.RESOLVED.value] else None

            # Calculate priority
            report_cnt = 1 + (3 if i % 5 == 0 else 0)  # some complaints have duplicate reports
            priority_score, priority_breakdown = calculate_priority_score(
                severity_score=sev_score,
                issue_type=itype,
                report_count=report_cnt,
                days_open=days_open,
                lat=c_lat,
                lon=c_lon,
            )

            # Embeddings
            emb = embedding_extractor.extract_embedding(pil_img)
            phash = embedding_extractor.extract_phash(pil_img)

            resolved_at = created_at + timedelta(days=random.randint(1, 4)) if c_status == ComplaintStatus.RESOLVED.value else None
            resolved_img = image_assets["unverified"][1] if c_status == ComplaintStatus.RESOLVED.value else None

            desc = random.choice(descriptions[itype])
            addr = addresses[i % len(addresses)]

            complaint = Complaint(
                reporter_id=reporter.id,
                issue_type=itype,
                description=desc,
                image_path=img_url,
                latitude=c_lat,
                longitude=c_lon,
                address_text=addr,
                severity_level=sev_level,
                severity_score=sev_score,
                severity_explanation=sev_exp,
                priority_score=priority_score,
                priority_breakdown=priority_breakdown,
                status=c_status,
                report_count=report_cnt,
                detection_confidence=det_conf,
                image_embedding=emb,
                image_phash=phash,
                assigned_to=assignee.id if assignee else None,
                resolved_image_path=resolved_img,
                created_at=created_at,
                updated_at=created_at,
                resolved_at=resolved_at,
            )
            db.add(complaint)
            db.flush()

            # Add detections
            for d in detections_data:
                det_rec = Detection(
                    complaint_id=complaint.id,
                    class_name=d["class_name"],
                    confidence=d["confidence"],
                    bbox=d["bbox"],
                    area_ratio=d["area_ratio"],
                )
                db.add(det_rec)

            # Status history
            hist1 = StatusHistory(
                complaint_id=complaint.id,
                old_status=None,
                new_status=ComplaintStatus.SUBMITTED.value,
                changed_by=reporter.id,
                note="Complaint submitted via citizen portal",
                created_at=created_at,
            )
            db.add(hist1)

            if c_status != ComplaintStatus.SUBMITTED.value:
                hist2 = StatusHistory(
                    complaint_id=complaint.id,
                    old_status=ComplaintStatus.SUBMITTED.value,
                    new_status=c_status,
                    changed_by=authority_users[0].id,
                    note=f"Status transitioned to {c_status}",
                    created_at=created_at + timedelta(hours=6),
                )
                db.add(hist2)

            # Seed duplicate reports if report_cnt > 1
            if report_cnt > 1:
                for rep_idx in range(1, report_cnt):
                    dup_rep = ComplaintReport(
                        complaint_id=complaint.id,
                        reporter_id=citizen_users[(rep_idx + i) % len(citizen_users)].id,
                        image_path=img_url,
                        description=f"Additional report confirmation from nearby user #{rep_idx}",
                        created_at=created_at + timedelta(hours=rep_idx * 4),
                    )
                    db.add(dup_rep)

            complaints_created += 1

        db.commit()
        logger.info("Successfully seeded %d complaints with detections, reports, and status history!", complaints_created)

    except Exception as e:
        db.rollback()
        logger.error("Error during database seed: %s", str(e), exc_info=True)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
