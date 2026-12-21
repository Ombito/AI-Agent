from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Bot, User, Conversation, ChannelProvider, Message, MessageRole, MarketplaceTemplate
from app.schemas import BotInput, BotPatch, BotOut, BotTestChatInput, BotTestChatOut, MarketplaceTemplateOut
from app.messaging import generate_bot_reply
from app.config import settings

router = APIRouter(prefix="/api/v1/bots", tags=["Bots"])


@router.get("/marketplace", response_model=list[MarketplaceTemplateOut])
def list_marketplace(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    templates = db.query(MarketplaceTemplate).order_by(MarketplaceTemplate.featured.desc(), MarketplaceTemplate.trending.desc(), MarketplaceTemplate.name.asc()).all()
    installed_ids = {row[0] for row in db.query(Bot.marketplace_template_id).filter(Bot.user_id == user.id, Bot.marketplace_template_id.is_not(None)).all()}
    return [{**{column.name: getattr(item, column.name) for column in item.__table__.columns}, "installed": item.id in installed_ids} for item in templates]


@router.post("/marketplace/{template_id}/install", response_model=BotOut, status_code=status.HTTP_201_CREATED)
def install_marketplace_bot(template_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    template = db.query(MarketplaceTemplate).filter(MarketplaceTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Marketplace bot not found")

    existing = db.query(Bot).filter(Bot.user_id == user.id, Bot.marketplace_template_id == template.id).first()
    if existing:
        return existing

    if float(template.price_amount or 0) > 0:
        from app.models import Payment
        paid = db.query(Payment).filter(
            Payment.user_id == user.id,
            Payment.marketplace_template_id == template.id,
            Payment.status == "COMPLETED"
        ).first()
        if not paid:
            raise HTTPException(status_code=402, detail="Payment is required before installing this bot. Start checkout from the marketplace.")

    bot = Bot(
        user_id=user.id, name=template.name, description=template.description,
        instructions=template.instructions, language="English", status="Draft",
        welcome=template.welcome, marketplace_template_id=template.id, marketplace_image_url=template.image_url
    )
    db.add(bot)
    template.installs_count += 1
    db.commit()
    db.refresh(bot)
    return bot


@router.get("", response_model=list[BotOut])
def list_bots(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Bot).filter(Bot.user_id == user.id).order_by(Bot.created_at.desc()).all()


@router.post("", response_model=BotOut, status_code=status.HTTP_201_CREATED)
def create_bot(data: BotInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    payload = data.model_dump(exclude={"id"})
    bot = Bot(id=data.id, user_id=user.id, **payload) if data.id else Bot(user_id=user.id, **payload)
    db.add(bot)
    db.commit()
    db.refresh(bot)
    return bot


@router.get("/{bot_id}", response_model=BotOut)
def get_bot(bot_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bot = db.query(Bot).filter(Bot.id == bot_id, Bot.user_id == user.id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    return bot


@router.patch("/{bot_id}", response_model=BotOut)
def update_bot(bot_id: str, data: BotPatch, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bot = db.query(Bot).filter(Bot.id == bot_id, Bot.user_id == user.id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(bot, key, value)
    db.commit()
    db.refresh(bot)
    return bot


@router.delete("/{bot_id}")
def delete_bot(bot_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bot = db.query(Bot).filter(Bot.id == bot_id, Bot.user_id == user.id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    db.delete(bot)
    db.commit()
    return {"message": "Bot deleted"}


@router.post("/{bot_id}/test-chat", response_model=BotTestChatOut)
async def test_chat(bot_id: str, data: BotTestChatInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Send a message to a saved bot in the private web preview."""
    bot = db.query(Bot).filter(Bot.id == bot_id, Bot.user_id == user.id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    if not settings.openai_api_key:
        raise HTTPException(status_code=503, detail="AI is not configured yet. Add OPENAI_API_KEY to backend/.env and restart the backend.")

    conversation = None
    if data.conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == data.conversation_id,
            Conversation.user_id == user.id,
            Conversation.bot_id == bot.id,
            Conversation.channel == ChannelProvider.WEB_CHAT,
        ).first()
        if not conversation:
            raise HTTPException(status_code=404, detail="Preview conversation not found")
    else:
        conversation = Conversation(
            user_id=user.id, bot_id=bot.id, customer_name="Web preview",
            channel=ChannelProvider.WEB_CHAT, status="Open"
        )
        db.add(conversation)
        db.flush()

    incoming = Message(conversation_id=conversation.id, role=MessageRole.USER, content=data.message.strip())
    db.add(incoming)
    conversation.updated_at = incoming.created_at
    db.commit()
    db.refresh(incoming)

    try:
        reply = await generate_bot_reply(db, bot, user.id, data.message.strip(), conversation)
    except Exception:
        db.rollback()
        # Keep the customer's message in history and return a clear server error.
        raise HTTPException(status_code=502, detail="The AI provider could not generate a response. Check your API key, model access and backend logs.")

    outgoing = Message(conversation_id=conversation.id, role=MessageRole.ASSISTANT, content=reply)
    db.add(outgoing)
    conversation.updated_at = outgoing.created_at
    db.commit()
    db.refresh(outgoing)
    return {"conversation_id": conversation.id, "user_message": incoming, "assistant_message": outgoing}
