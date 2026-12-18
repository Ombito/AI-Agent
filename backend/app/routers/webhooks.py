import hashlib
import hmac
import logging
from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import ChannelConnection, ChannelProvider
from app.channel_security import decrypt_credentials
from app.messaging import process_incoming

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/webhooks", tags=["Provider webhooks"])


@router.get("/whatsapp/{connection_id}")
def verify_whatsapp_webhook(connection_id: str, request: Request, db: Session = Depends(get_db)):
    connection = db.query(ChannelConnection).filter(ChannelConnection.id == connection_id, ChannelConnection.provider == ChannelProvider.WHATSAPP, ChannelConnection.connected.is_(True)).first()
    if not connection:
        raise HTTPException(status_code=404, detail="WhatsApp connection not found")
    credentials = decrypt_credentials(connection.encrypted_credentials)
    mode = request.query_params.get("hub.mode")
    verify_token = request.query_params.get("hub.verify_token")
    challenge = request.query_params.get("hub.challenge")
    if mode == "subscribe" and hmac.compare_digest(verify_token or "", credentials.get("verify_token", "")):
        return Response(content=challenge or "", media_type="text/plain")
    raise HTTPException(status_code=403, detail="Webhook verification failed")


@router.post("/whatsapp/{connection_id}")
async def receive_whatsapp_webhook(connection_id: str, request: Request, db: Session = Depends(get_db)):
    connection = db.query(ChannelConnection).filter(ChannelConnection.id == connection_id, ChannelConnection.provider == ChannelProvider.WHATSAPP, ChannelConnection.connected.is_(True)).first()
    if not connection:
        raise HTTPException(status_code=404, detail="WhatsApp connection not found")
    credentials = decrypt_credentials(connection.encrypted_credentials)
    raw = await request.body()
    signature = request.headers.get("X-Hub-Signature-256", "")
    expected = "sha256=" + hmac.new(credentials["app_secret"].encode(), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature, expected):
        raise HTTPException(status_code=401, detail="Invalid Meta webhook signature")
    payload = await request.json()
    for entry in payload.get("entry", []):
        for change in entry.get("changes", []):
            value = change.get("value", {})
            for message in value.get("messages", []):
                contact = next((c for c in value.get("contacts", []) if c.get("wa_id") == message.get("from")), {})
                profile = contact.get("profile", {})
                await process_incoming(
                    db, connection, str(message.get("from", "")), str(message.get("id", "")),
                    profile.get("name") or str(message.get("from", "Customer")),
                    message.get("text", {}).get("body", "") if message.get("type") == "text" else "",
                )
    return {"status": "received"}


@router.post("/telegram/{connection_id}")
async def receive_telegram_webhook(connection_id: str, request: Request, db: Session = Depends(get_db), secret: str | None = Header(default=None, alias="X-Telegram-Bot-Api-Secret-Token")):
    connection = db.query(ChannelConnection).filter(ChannelConnection.id == connection_id, ChannelConnection.provider == ChannelProvider.TELEGRAM, ChannelConnection.connected.is_(True)).first()
    if not connection:
        raise HTTPException(status_code=404, detail="Telegram connection not found")
    credentials = decrypt_credentials(connection.encrypted_credentials)
    if not hmac.compare_digest(secret or "", credentials.get("webhook_secret", "")):
        raise HTTPException(status_code=401, detail="Invalid Telegram webhook secret")
    payload = await request.json()
    message = payload.get("message") or payload.get("edited_message") or {}
    sender = message.get("from", {})
    chat = message.get("chat", {})
    await process_incoming(
        db, connection, str(chat.get("id", "")),
        f"tg:{chat.get('id')}:{message.get('message_id')}",
        sender.get("first_name") or sender.get("username") or str(chat.get("id", "Customer")),
        message.get("text", ""),
    )
    return {"status": "received"}
