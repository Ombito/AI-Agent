from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Conversation, Message, User
from app.schemas import ConversationOut, ConversationDetail, ConversationStatusInput, MessageInput, MessageOut

router = APIRouter(prefix="/api/v1/conversations", tags=["Conversations"])


@router.get("", response_model=list[ConversationOut])
def list_conversations(
    status_filter: str | None = Query(default=None, alias="status"),
    channel: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    query = db.query(Conversation).filter(Conversation.user_id == user.id)
    if status_filter:
        query = query.filter(Conversation.status == status_filter)
    if channel:
        query = query.filter(Conversation.channel == channel.upper())
    return query.order_by(Conversation.updated_at.desc()).all()


@router.get("/{conversation_id}", response_model=ConversationDetail)
def get_conversation(conversation_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conversation = (
        db.query(Conversation)
        .options(selectinload(Conversation.messages))
        .filter(Conversation.id == conversation_id, Conversation.user_id == user.id)
        .first()
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.patch("/{conversation_id}", response_model=ConversationOut)
def update_conversation(conversation_id: str, data: ConversationStatusInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id, Conversation.user_id == user.id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    conversation.status = data.status
    db.commit()
    db.refresh(conversation)
    return conversation


@router.post("/{conversation_id}/messages", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
def add_message(conversation_id: str, data: MessageInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id, Conversation.user_id == user.id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    message = Message(conversation_id=conversation.id, **data.model_dump())
    db.add(message)
    conversation.updated_at = message.created_at
    db.commit()
    db.refresh(message)
    return message
