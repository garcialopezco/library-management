from sqlmodel import create_engine, Session, SQLModel, select
from app.core.config import settings
from app.models.models import User
from app.core.security import get_password_hash

engine = create_engine(settings.DATABASE_URL, connect_args={"check_same_thread": False})


def init_db():
    SQLModel.metadata.create_all(engine)
    seed_data()


def seed_data():
    with Session(engine) as session:
        users_to_seed = [
            {
                "email": "alice@example.com",
                "name": "Alice Example",
                "password": "password1",
            },
            {
                "email": "bob@example.com",
                "name": "Bob Example",
                "password": "password2",
            },
        ]
        for user_data in users_to_seed:
            statement = select(User).where(User.email == user_data["email"])
            existing_user = session.exec(statement).first()
            if not existing_user:
                user = User(
                    email=user_data["email"],
                    name=user_data["name"],
                    password_hash=get_password_hash(user_data["password"]),
                )
                session.add(user)
        session.commit()


def get_session():
    with Session(engine) as session:
        yield session
