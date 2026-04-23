import pytest
from pydantic import ValidationError


def test_settings_raises_without_jwt_secret(monkeypatch):
    monkeypatch.delenv("JWT_SECRET", raising=False)
    from app.config import Settings

    with pytest.raises(ValidationError):
        Settings()


def test_settings_reads_jwt_secret_from_env(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "my-test-secret")
    from app.config import Settings

    s = Settings()
    assert s.jwt_secret == "my-test-secret"
    assert s.token_expire_minutes == 15
