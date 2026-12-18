import secrets
import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Bot, ChannelConnection, ChannelProvider, User
from app.schemas import ChannelPatch, ChannelOut, TelegramConnectInput, WhatsAppConnectInput
from app.channel_security import encrypt_credentials

router = APIRouter(prefix="/api/v1/channels", tags=["Channels"])


def _require_bot(db: Session, user: User, bot_id: str) -> Bot:
    bot = db.query(Bot).filter(Bot.id == bot_id, Bot.user_id == user.id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Select a chatbot that belongs to your workspace")
    return bot


def _channel_out(connection: ChannelConnection) -> dict:
    base = settings.public_base_url.rstrip("/")
    provider = connection.provider.value.lower()
    return {
        "id": connection.id, "provider": connection.provider, "connected": connection.connected,
        "display_name": connection.display_name, "external_account_id": connection.external_account_id,
        "bot_id": connection.bot_id,
        "webhook_url": f"{base}/webhooks/{provider}/{connection.id}" if base else None,
        "created_at": connection.created_at, "updated_at": connection.updated_at,
    }


def _public_webhook_base() -> str:
    base = settings.public_base_url.rstrip("/")
    if not base.startswith("https://"):
        raise HTTPException(status_code=400, detail="Set PUBLIC_BASE_URL to your public HTTPS backend URL before connecting a channel")
    return base


@router.get("", response_model=list[ChannelOut])
def list_channels(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(ChannelConnection).filter(ChannelConnection.user_id == user.id).all()
    return [_channel_out(row) for row in rows]


@router.post("/telegram/connect", response_model=ChannelOut)
async def connect_telegram(data: TelegramConnectInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bot = _require_bot(db, user, data.bot_id)
    base = _public_webhook_base()
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            check = await client.get(f"https://api.telegram.org/bot{data.bot_token}/getMe")
            check.raise_for_status()
            identity = check.json()
            if not identity.get("ok"):
                raise HTTPException(status_code=400, detail="Telegram rejected this bot token")
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=400, detail="Could not verify Telegram bot token. Check the token and try again.") from exc

    connection = db.query(ChannelConnection).filter(ChannelConnection.user_id == user.id, ChannelConnection.provider == ChannelProvider.TELEGRAM).first()
    if not connection:
        connection = ChannelConnection(user_id=user.id, provider=ChannelProvider.TELEGRAM)
        db.add(connection)
        db.flush()
    webhook_secret = secrets.token_hex(32)
    connection.bot_id = bot.id
    connection.display_name = "@" + identity["result"].get("username", "telegram_bot")
    connection.external_account_id = str(identity["result"].get("id", ""))
    connection.encrypted_credentials = encrypt_credentials({"bot_token": data.bot_token, "webhook_secret": webhook_secret})
    connection.connected = True
    db.commit()
    db.refresh(connection)
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            result = await client.post(
                f"https://api.telegram.org/bot{data.bot_token}/setWebhook",
                json={"url": f"{base}/webhooks/telegram/{connection.id}", "secret_token": webhook_secret, "allowed_updates": ["message"]},
            )
            result.raise_for_status()
            if not result.json().get("ok"):
                raise RuntimeError(result.json().get("description", "Telegram webhook registration failed"))
    except Exception as exc:
        connection.encrypted_credentials = None
        connection.connected = False
        db.commit()
        raise HTTPException(status_code=502, detail=f"Telegram verified the bot but webhook setup failed: {exc}") from exc
    connection.connected = True
    db.commit()
    db.refresh(connection)
    return _channel_out(connection)


@router.post("/whatsapp/connect", response_model=ChannelOut)
async def connect_whatsapp(data: WhatsAppConnectInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bot = _require_bot(db, user, data.bot_id)
    base = _public_webhook_base()
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            check = await client.get(
                f"https://graph.facebook.com/{settings.meta_graph_version}/{data.phone_number_id}",
                params={"fields": "display_phone_number,verified_name"},
                headers={"Authorization": f"Bearer {data.access_token}"},
            )
            check.raise_for_status()
            identity = check.json()
            subscribe = await client.post(
                f"https://graph.facebook.com/{settings.meta_graph_version}/{data.waba_id}/subscribed_apps",
                headers={"Authorization": f"Bearer {data.access_token}"},
            )
            subscribe.raise_for_status()
    except httpx.HTTPStatusError as exc:
        detail = "Meta rejected the WhatsApp credentials or the token lacks required permissions."
        try:
            detail = exc.response.json().get("error", {}).get("message", detail)
        except Exception:
            pass
        raise HTTPException(status_code=400, detail=detail) from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Could not reach Meta Graph API") from exc

    connection = db.query(ChannelConnection).filter(ChannelConnection.user_id == user.id, ChannelConnection.provider == ChannelProvider.WHATSAPP).first()
    if not connection:
        connection = ChannelConnection(user_id=user.id, provider=ChannelProvider.WHATSAPP)
        db.add(connection)
    connection.bot_id = bot.id
    connection.display_name = identity.get("verified_name") or identity.get("display_phone_number") or "WhatsApp Business"
    connection.external_account_id = data.phone_number_id
    connection.encrypted_credentials = encrypt_credentials({
        "phone_number_id": data.phone_number_id, "waba_id": data.waba_id,
        "access_token": data.access_token, "verify_token": data.verify_token,
        "app_secret": data.app_secret,
    })
    connection.connected = True
    db.commit()
    db.refresh(connection)
    # Meta performs GET verification and then sends message events to this unique callback URL.
    return _channel_out(connection)


@router.patch("/{provider}", response_model=ChannelOut)
def update_channel(provider: str, data: ChannelPatch, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    try:
        channel_provider = ChannelProvider(provider.upper())
    except ValueError:
        raise HTTPException(status_code=400, detail="Unsupported channel provider")
    connection = db.query(ChannelConnection).filter(ChannelConnection.user_id == user.id, ChannelConnection.provider == channel_provider).first()
    if not connection:
        connection = ChannelConnection(user_id=user.id, provider=channel_provider)
        db.add(connection)
    for key, value in data.model_dump(exclude_unset=True).items():
        if key in {"connected", "display_name", "external_account_id", "bot_id"}:
            setattr(connection, key, value)
    db.commit()
    db.refresh(connection)
    return _channel_out(connection)


@router.delete("/{provider}")
async def disconnect_channel(provider: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    try:
        channel_provider = ChannelProvider(provider.upper())
    except ValueError:
        raise HTTPException(status_code=400, detail="Unsupported channel provider")
    connection = db.query(ChannelConnection).filter(ChannelConnection.user_id == user.id, ChannelConnection.provider == channel_provider).first()
    if connection:
        if channel_provider == ChannelProvider.TELEGRAM and connection.encrypted_credentials:
            from app.channel_security import decrypt_credentials
            credentials = decrypt_credentials(connection.encrypted_credentials)
            try:
                async with httpx.AsyncClient(timeout=10) as client:
                    await client.post(f"https://api.telegram.org/bot{credentials['bot_token']}/deleteWebhook")
            except httpx.HTTPError:
                pass
        connection.connected = False
        connection.encrypted_credentials = None
        connection.external_account_id = None
        connection.display_name = None
        connection.bot_id = None
        db.commit()
    return {"message": f"{channel_provider.value} disconnected"}
