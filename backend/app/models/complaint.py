from datetime import datetime, timezone
import enum
from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.db import Base

class ComplaintStatus(str, enum.Enum):
    SUBMITTED = "submitted"
    VERIFIED = "verified"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    REJECTED = "rejected"

class SeverityLevel(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    issue_type = Column(String(100), index=True, nullable=False)
    description = Column(Text, nullable=True)
    image_path = Column(String(512), nullable=False)
    
    latitude = Column(Float, nullable=False, index=True)
    longitude = Column(Float, nullable=False, index=True)
    address_text = Column(String(512), nullable=True)

    severity_level = Column(String(50), default=SeverityLevel.LOW.value, nullable=False)
    severity_score = Column(Float, default=0.0, nullable=False)
    severity_explanation = Column(Text, nullable=True)

    priority_score = Column(Float, default=0.0, index=True, nullable=False)
    priority_breakdown = Column(JSON, nullable=True)

    status = Column(String(50), default=ComplaintStatus.SUBMITTED.value, index=True, nullable=False)
    report_count = Column(Integer, default=1, nullable=False)
    detection_confidence = Column(Float, default=0.0, nullable=False)
    
    image_embedding = Column(JSON, nullable=True)
    image_phash = Column(String(64), nullable=True)

    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    resolved_image_path = Column(String(512), nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    reporter = relationship("User", foreign_keys=[reporter_id], back_populates="complaints")
    assignee = relationship("User", foreign_keys=[assigned_to], back_populates="assigned_complaints")
    reports = relationship("ComplaintReport", back_populates="complaint", cascade="all, delete-orphan")
    detections = relationship("Detection", back_populates="complaint", cascade="all, delete-orphan")
    status_history = relationship("StatusHistory", back_populates="complaint", cascade="all, delete-orphan")
