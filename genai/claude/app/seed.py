from sqlalchemy.orm import Session

from app.models import User
from app.security import hash_password

SEED_USERS = [
    {
        "name": "Alice Example",
        "email": "alice@example.com",
        "password": "password1",
    },
    {
        "name": "Bob Example",
        "email": "bob@example.com",
        "password": "password2",
    },
]


def seed_users(db: Session) -> None:
    for user_data in SEED_USERS:
        exists = db.query(User).filter(User.email == user_data["email"]).first()
        if not exists:
            db.add(
                User(
                    name=user_data["name"],
                    email=user_data["email"],
                    password_hash=hash_password(user_data["password"]),
                )
            )
    db.commit()
