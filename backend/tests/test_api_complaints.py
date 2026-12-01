from fastapi import status


def test_auth_register_login(client):
    # Register
    reg_resp = client.post(
        "/api/v1/auth/register",
        json={"name": "Alice Citizen", "email": "alice@test.com", "password": "securepassword123"},
    )
    assert reg_resp.status_code == status.HTTP_201_CREATED
    data = reg_resp.json()
    assert "access_token" in data
    assert data["user"]["email"] == "alice@test.com"

    # Login
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@test.com", "password": "securepassword123"},
    )
    assert login_resp.status_code == status.HTTP_200_OK
    assert "access_token" in login_resp.json()


def test_complaint_preview(client, sample_image_bytes):
    files = {"file": ("test_pothole.jpg", sample_image_bytes, "image/jpeg")}
    response = client.post("/api/v1/complaints/preview", files=files)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert "issue_type" in data
    assert "severity_score" in data
    assert "priority_score" in data


def test_unauthenticated_complaints_access(client):
    response = client.get("/api/v1/complaints")
    assert response.status_code == status.HTTP_401_UNAUTHORIZED
