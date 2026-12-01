from fastapi import status
from app.models.complaint import Complaint, ComplaintStatus, SeverityLevel
from app.models.user import User, UserRole
from app.core.security import get_password_hash, create_access_token
from app.seed import ensure_default_staff_users


def test_ensure_default_staff_users_idempotent(db, test_citizen_user):
    created = ensure_default_staff_users(db)
    assert len(created) == 3

    emails = {u.email for u in db.query(User).all()}
    assert "admin@civiclens.gov" in emails
    assert "officer1@civiclens.gov" in emails
    assert "officer2@civiclens.gov" in emails
    assert test_citizen_user.email in emails

    # Running again creates nothing and keeps citizen untouched
    created_again = ensure_default_staff_users(db)
    assert len(created_again) == 0


def test_authority_and_admin_login_and_staff_list(client, db):
    ensure_default_staff_users(db)

    # Authority login
    auth_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "officer1@civiclens.gov", "password": "officer123"},
    )
    assert auth_resp.status_code == status.HTTP_200_OK
    auth_token = auth_resp.json()["access_token"]
    assert auth_resp.json()["user"]["role"] == "authority"

    # Admin login
    admin_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@civiclens.gov", "password": "admin123"},
    )
    assert admin_resp.status_code == status.HTTP_200_OK
    admin_token = admin_resp.json()["access_token"]
    assert admin_resp.json()["user"]["role"] == "admin"

    # Authority staff list accessible by authority and admin
    staff_resp = client.get(
        "/api/v1/auth/authorities",
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert staff_resp.status_code == status.HTTP_200_OK
    staff_emails = {u["email"] for u in staff_resp.json()}
    assert staff_emails == {"admin@civiclens.gov", "officer1@civiclens.gov", "officer2@civiclens.gov"}

    # Admin user management endpoints
    users_resp = client.get(
        "/api/v1/auth/users",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert users_resp.status_code == status.HTTP_200_OK

    # Non-admin authority blocked from /auth/users
    forbidden_resp = client.get(
        "/api/v1/auth/users",
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert forbidden_resp.status_code == status.HTTP_403_FORBIDDEN


def test_authority_assign_status_and_analytics(client, db, test_citizen_user):
    ensure_default_staff_users(db)
    officer = db.query(User).filter(User.email == "officer1@civiclens.gov").first()
    officer_token = create_access_token(subject=officer.id, role=officer.role)

    complaint = Complaint(
        reporter_id=test_citizen_user.id,
        issue_type="pothole",
        description="Test pothole for authority workflow",
        image_path="/static/uploads/test.jpg",
        latitude=37.7749,
        longitude=-122.4194,
        address_text="100 Market St",
        severity_level=SeverityLevel.HIGH.value,
        severity_score=0.72,
        severity_explanation="Large pothole",
        priority_score=78.5,
        status=ComplaintStatus.SUBMITTED.value,
        report_count=1,
        detection_confidence=0.9,
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    # Assign complaint to officer
    assign_resp = client.patch(
        f"/api/v1/complaints/{complaint.id}/assign",
        json={"assigned_to": officer.id},
        headers={"Authorization": f"Bearer {officer_token}"},
    )
    assert assign_resp.status_code == status.HTTP_200_OK
    assigned_data = assign_resp.json()
    assert assigned_data["assigned_to"] == officer.id
    assert assigned_data["status"] == "assigned"
    assert assigned_data["status_history"][-1]["old_status"] == "submitted"
    assert assigned_data["status_history"][-1]["new_status"] == "assigned"

    # Reject assigning to a citizen
    bad_assign = client.patch(
        f"/api/v1/complaints/{complaint.id}/assign",
        json={"assigned_to": test_citizen_user.id},
        headers={"Authorization": f"Bearer {officer_token}"},
    )
    assert bad_assign.status_code == status.HTTP_400_BAD_REQUEST

    # Update status to resolved without file
    status_resp = client.patch(
        f"/api/v1/complaints/{complaint.id}/status",
        params={"status": "resolved", "note": "Repaired asphalt"},
        headers={"Authorization": f"Bearer {officer_token}"},
    )
    assert status_resp.status_code == status.HTTP_200_OK
    assert status_resp.json()["status"] == "resolved"

    # Analytics endpoints
    headers = {"Authorization": f"Bearer {officer_token}"}
    assert client.get("/api/v1/analytics/summary", headers=headers).status_code == status.HTTP_200_OK
    assert client.get("/api/v1/analytics/heatmap", headers=headers).status_code == status.HTTP_200_OK
    assert client.get("/api/v1/analytics/trends", headers=headers).status_code == status.HTTP_200_OK
