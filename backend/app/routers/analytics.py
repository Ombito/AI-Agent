from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Bot, Conversation, ChannelConnection, Message, User

router = APIRouter(prefix="/api/v1/analytics", tags=["Analytics"])


@router.get("/overview")
def overview(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bot_count = db.query(func.count(Bot.id)).filter(Bot.user_id == user.id).scalar() or 0
    active_bots = db.query(func.count(Bot.id)).filter(
        Bot.user_id == user.id, Bot.status == "Active"
    ).scalar() or 0
    conversation_count = db.query(func.count(Conversation.id)).filter(
        Conversation.user_id == user.id
    ).scalar() or 0
    open_conversations = db.query(func.count(Conversation.id)).filter(
        Conversation.user_id == user.id, Conversation.status == "Open"
    ).scalar() or 0
    connected_channels = db.query(func.count(ChannelConnection.id)).filter(
        ChannelConnection.user_id == user.id, ChannelConnection.connected.is_(True)
    ).scalar() or 0
    message_count = db.query(func.count(Message.id)).join(
        Conversation, Message.conversation_id == Conversation.id
    ).filter(Conversation.user_id == user.id).scalar() or 0

    channel_rows = db.query(Conversation.channel, func.count(Conversation.id)).filter(
        Conversation.user_id == user.id
    ).group_by(Conversation.channel).all()
    channel_breakdown = {str(channel.value if hasattr(channel, "value") else channel): count
                         for channel, count in channel_rows}

    return {
        "bot_count": bot_count,
        "active_bots": active_bots,
        "conversation_count": conversation_count,
        "open_conversations": open_conversations,
        "connected_channels": connected_channels,
        "message_count": message_count,
        "channel_breakdown": channel_breakdown,
    }
