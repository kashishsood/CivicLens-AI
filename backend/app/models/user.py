from datetime import datetime, timezone
import enum
from sqlalchemy import Column, DateTime, Enum, Integer, String
from sqlalchemy.orm import relationship
from app.db import Base


class UserRole(str, enum.Enum):
    CITIZEN = "citizen"
    AUTHORITY = "authority"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default=UserRole.CITIZEN.value, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    complaints = relationship("Complaint", foreign_keys="Complaint.reporter_id", back_populates="reporter")
    assigned_complaints = relationship("Complaint", foreign_keys="Complaint.assigned_to", back_populates="assignee")
    reports = relationship("ComplaintReport", back_populates="reporter")
    status_changes = relationship("StatusHistory", back_populates="changer")
