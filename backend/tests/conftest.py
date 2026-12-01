import os
import io
import pytest
from PIL import Image, ImageDraw
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Override DB settings for tests
os.environ["ENV"] = "test"
os.environ["SECRET_KEY"] = "test-secret-key-1234567890"

from app.db import Base, get_db
from app.main import app
from app.core.security import get_password_hash, create_access_token
from app.models.user import User, UserRole

# SQLite in-memory or Postgres test DB
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db():
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client(db):
    def _override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def sample_image_bytes():
    img = Image.new("RGB", (600, 400), color=(100, 150, 200))
    draw = ImageDraw.Draw(img)
    draw.rectangle([150, 100, 450, 300], fill=(50, 50, 50), outline=(255, 0, 0))
    draw.text((200, 180), "POTHOLE TEST", fill=(255, 255, 255))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


@pytest.fixture
def test_citizen_user(db):
    user = User(
        name="Test Citizen",
        email="citizen@test.com",
        password_hash=get_password_hash("password123"),
        role=UserRole.CITIZEN.value,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def test_authority_user(db):
    user = User(
        name="Test Authority Officer",
        email="authority@test.com",
        password_hash=get_password_hash("password123"),
        role=UserRole.AUTHORITY.value,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def citizen_token(test_citizen_user):
    return create_access_token(subject=test_citizen_user.id, role=test_citizen_user.role)


@pytest.fixture
def authority_token(test_authority_user):
    return create_access_token(subject=test_authority_user.id, role=test_authority_user.role)
