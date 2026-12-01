import sys
import os

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.db import SessionLocal
from app.schemas.auth import UserRegister
from app.models.user import UserRole
from app.api.routes.auth import register_user

db = SessionLocal()
user_in = UserRegister(
    name="Test API",
    email="test9@example.com",
    password="password123",
    role=UserRole.CITIZEN
)

try:
    register_user(user_in, db)
    print("Success")
except Exception as e:
    import traceback
    traceback.print_exc()
