from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import ChannelConnection, ChannelProvider, User
from app.schemas import ChannelPatch, ChannelOut

router = APIRouter(prefix="/api/v1/channels", tags=["Channels"])


@router.get("", response_model=list[ChannelOut])
def list_channels(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(ChannelConnection).filter(ChannelConnection.user_id == user.id).all()


@router.patch("/{provider}", response_model=ChannelOut)
def update_channel(provider: str, data: ChannelPatch, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    try:
        channel_provider = ChannelProvider(provider.upper())
    except ValueError:
        raise HTTPException(status_code=400, detail="Unsupported provider. Use WEB_CHAT, WHATSAPP, TELEGRAM or DISCORD.")

    connection = db.query(ChannelConnection).filter(
        ChannelConnection.user_id == user.id,
        ChannelConnection.provider == channel_provider
    ).first()

    if not connection:
        connection = ChannelConnection(user_id=user.id, provider=channel_provider)
        db.add(connection)

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(connection, key, value)

    db.commit()
    db.refresh(connection)
    return connection


@router.delete("/{provider}")
def disconnect_channel(provider: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    try:
        channel_provider = ChannelProvider(provider.upper())
    except ValueError:
        raise HTTPException(status_code=400, detail="Unsupported channel provider")

    connection = db.query(ChannelConnection).filter(
        ChannelConnection.user_id == user.id,
        ChannelConnection.provider == channel_provider
    ).first()
    if connection:
        connection.connected = False
        connection.external_account_id = None
        connection.display_name = None
        db.commit()
    return {"message": f"{channel_provider.value} disconnected"}
