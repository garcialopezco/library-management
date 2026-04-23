import pytest
import jwt

from app.security import (
    create_token,
    decode_token,
    hash_password,
    verify_password,
)


def test_hash_is_not_plaintext():
    h = hash_password("secret")
    assert h != "secret"
    assert len(h) > 20


def test_verify_correct_password():
    h = hash_password("correct")
    assert verify_password("correct", h) is True


def test_verify_wrong_password():
    h = hash_password("correct")
    assert verify_password("wrong", h) is False


def test_token_roundtrip():
    token = create_token(42)
    assert decode_token(token) == 42


def test_token_roundtrip_user_one():
    token = create_token(1)
    assert decode_token(token) == 1


def test_alg_none_bypass_rejected():
    """Tokens signed with alg:none must be rejected."""
    evil = jwt.encode({"sub": "1"}, "", algorithm="none")
    with pytest.raises((jwt.InvalidTokenError, Exception)):
        decode_token(evil)


def test_tampered_token_rejected():
    """Tokens with a wrong signature must be rejected."""
    token = create_token(1)
    tampered = token[:-4] + "XXXX"
    with pytest.raises((jwt.InvalidTokenError, Exception)):
        decode_token(tampered)
