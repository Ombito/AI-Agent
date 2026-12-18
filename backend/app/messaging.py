import hashlib
import hmac
import logging
from typing import Any
import httpx
from sqlalchemy.orm import Session
from app.config import settings
from app.models import Bot, ChannelConnection, ChannelProvider, Conversation, Message, MessageRole, KnowledgeSource
from app.channel_security import decrypt_credentials

logger = logging.getLogger(__name__)


async def generate_bot_reply(db: Session, bot: Bot, user_id: str, incoming: str, conversation: Conversation) -> str:
    if not settings.openai_api_key:
        return "This assistant is not fully configured yet. Please contact the workspace owner."
    history = db.query(Message).filter(Message.conversation_id == conversation.id).order_by(Message.created_at.desc()).limit(12).all()
    history.reverse()
    knowledge = db.query(KnowledgeSource).filter(KnowledgeSource.user_id == user_id).order_by(KnowledgeSource.updated_at.desc()).limit(8).all()
    knowledge_text = "\n\n".join(f"{item.title}: {item.content[:5000]}" for item in knowledge)
    system = bot.instructions or "Be helpful, accurate and concise."
    system += f"\n\nRespond in {bot.language}. Use the following workspace knowledge when relevant. Do not invent facts.\n{knowledge_text}"
    messages = [{"role": "system", "content": system}]
    for item in history:
        if item.role in (MessageRole.USER, MessageRole.ASSISTANT):
            messages.append({"role": "user" if item.role == MessageRole.USER else "assistant", "content": item.content})
    async with httpx.AsyncClient(timeout=35) as client:
        response = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.openai_api_key}"},
            json={"model": settings.openai_model, "messages": messages, "temperature": 0.3},
        )
        response.raise_for_status()
        payload = response.json()
        return payload["choices"][0]["message"]["content"].strip()


async def send_provider_message(connection: ChannelConnection, chat_id: str, text: str) -> None:
    credentials = decrypt_credentials(connection.encrypted_credentials)
    async with httpx.AsyncClient(timeout=25) as client:
        if connection.provider == ChannelProvider.TELEGRAM:
            token = credentials["bot_token"]
            response = await client.post(f"https://api.telegram.org/bot{token}/sendMessage", json={"chat_id": chat_id, "text": text[:4096]})
            response.raise_for_status()
            if not response.json().get("ok"):
                raise RuntimeError("Telegram rejected the outgoing message")
        elif connection.provider == ChannelProvider.WHATSAPP:
            token = credentials["access_token"]
            phone_id = credentials["phone_number_id"]
            response = await client.post(
                f"https://graph.facebook.com/{settings.meta_graph_version}/{phone_id}/messages",
                headers={"Authorization": f"Bearer {token}"},
                json={"messaging_product": "whatsapp", "recipient_type": "individual", "to": chat_id, "type": "text", "text": {"preview_url": False, "body": text[:4096]}},
            )
            response.raise_for_status()


async def process_incoming(
    db: Session,
    connection: ChannelConnection,
    external_chat_id: str,
    external_message_id: str,
    customer_name: str,
    text: str,
) -> None:
    if not text.strip() or not external_chat_id or not external_message_id:
        return
    if db.query(Message).filter(Message.external_message_id == external_message_id).first():
        return
    bot = db.get(Bot, connection.bot_id) if connection.bot_id else None
    if not bot or bot.user_id != connection.user_id:
        logger.error("No valid bot is assigned to channel connection %s", connection.id)
        return
    conversation = db.query(Conversation).filter(
        Conversation.user_id == connection.user_id,
        Conversation.bot_id == bot.id,
        Conversation.channel == connection.provider,
        Conversation.external_chat_id == external_chat_id,
    ).first()
    if not conversation:
        conversation = Conversation(
            user_id=connection.user_id, bot_id=bot.id, customer_name=(customer_name or external_chat_id)[:120],
            channel=connection.provider, status="Open", external_chat_id=external_chat_id,
        )
        db.add(conversation)
        db.flush()
    inbound = Message(conversation_id=conversation.id, role=MessageRole.USER, content=text[:20000], external_message_id=external_message_id[:200])
    db.add(inbound)
    db.flush()
    conversation.updated_at = inbound.created_at
    db.commit()
    try:
        reply = await generate_bot_reply(db, bot, connection.user_id, text, conversation)
    except Exception:
        logger.exception("AI response generation failed for conversation %s", conversation.id)
        reply = "I'm sorry, I'm having trouble responding right now. Please try again shortly."
    outbound = Message(conversation_id=conversation.id, role=MessageRole.ASSISTANT, content=reply)
    db.add(outbound)
    db.flush()
    conversation.updated_at = outbound.created_at
    db.commit()
    try:
        await send_provider_message(connection, external_chat_id, reply)
    except Exception:
        logger.exception("Could not deliver reply for conversation %s", conversation.id)
