import os

from app import create_app
from app.extensions import db
from app.models import AdminUser
from passlib.hash import pbkdf2_sha256

app = create_app()

with app.app_context():
    username = os.getenv("ADMIN_USERNAME")
    password = os.getenv("ADMIN_PASSWORD")
    
    if not username or not password:
        raise RuntimeError(
            "ADMIN_USERNAME and ADMIN_PASSWORD must be configured."
        )
    
    if len(password) < 16:
        raise ValueError("ADMIN_PASSWORD must contain at least 16 characters.")
    
    admin = AdminUser.query.filter_by(username=username).first()
    
    if admin:
        admin.password_hash = pbkdf2_sha256.hash(password)
        print(f"Admin password updated: {username}")
    else:
        admin = AdminUser(
            username=username,
            password_hash=pbkdf2_sha256.hash(password)
        )
    
        db.session.add(admin)
        print(f"Admin account created: {username}")
    
    db.session.commit()