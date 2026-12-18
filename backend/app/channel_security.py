import json
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from app.config import settings


def _fernet() -> Fernet:
    if not settings.channel_encryption_key:
        raise HTTPException(status_code=503, detail="Channel credential encryption is not configured. Set CHANNEL_ENCRYPTION_KEY in backend/.env.")
    try:
        return Fernet(settings.channel_encryption_key.encode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=500, detail="CHANNEL_ENCRYPTION_KEY is invalid. Generate a Fernet key and restart the backend.") from exc


def encrypt_credentials(values: dict) -> str:
    return _fernet().encrypt(json.dumps(values).encode("utf-8")).decode("utf-8")


def decrypt_credentials(value: str | None) -> dict:
    if not value:
        return {}
    try:
        return json.loads(_fernet().decrypt(value.encode("utf-8")).decode("utf-8"))
    except (InvalidToken, ValueError, TypeError) as exc:
        raise HTTPException(status_code=500, detail="Stored channel credentials could not be decrypted. Check CHANNEL_ENCRYPTION_KEY.") from exc
