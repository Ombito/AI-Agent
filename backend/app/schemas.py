from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from app.models import ChannelProvider, MessageRole


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserPublic(ORMModel):
    id: str
    name: str
    email: EmailStr
    created_at: datetime


class RegisterInput(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=10, max_length=100)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    user: UserPublic
    token: str
    token_type: str = "bearer"


class BotInput(BaseModel):
    id: str | None = None
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=500)
    instructions: str = Field(default="Be helpful, accurate and concise.", max_length=12000)
    language: str = Field(default="English", max_length=40)
    status: str = Field(default="Draft", pattern="^(Draft|Active|Paused)$")
    welcome: str = Field(default="Hello! How can I help you today?", max_length=1000)


class BotPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    instructions: str | None = Field(default=None, max_length=12000)
    language: str | None = Field(default=None, max_length=40)
    status: str | None = Field(default=None, pattern="^(Draft|Active|Paused)$")
    welcome: str | None = Field(default=None, max_length=1000)


class BotOut(ORMModel):
    id: str
    name: str
    description: str
    instructions: str
    language: str
    status: str
    welcome: str
    created_at: datetime
    updated_at: datetime


class KnowledgeInput(BaseModel):
    id: str | None = None
    title: str = Field(min_length=1, max_length=160)
    content: str = Field(min_length=1, max_length=100000)


class KnowledgePatch(BaseModel):
    title: str | None = Field(default=None, max_length=160)
    content: str | None = Field(default=None, max_length=100000)


class KnowledgeOut(ORMModel):
    id: str
    title: str
    content: str
    created_at: datetime
    updated_at: datetime


class ConversationOut(ORMModel):
    id: str
    bot_id: str | None
    customer_name: str
    channel: ChannelProvider
    status: str
    created_at: datetime
    updated_at: datetime


class MessageInput(BaseModel):
    role: MessageRole = MessageRole.AGENT
    content: str = Field(min_length=1, max_length=20000)


class MessageOut(ORMModel):
    id: str
    role: MessageRole
    content: str
    created_at: datetime


class ConversationDetail(ConversationOut):
    messages: list[MessageOut]


class ConversationStatusInput(BaseModel):
    status: str = Field(pattern="^(Open|Resolved|Pending)$")


class WhatsAppConnectInput(BaseModel):
    phone_number_id: str = Field(min_length=3, max_length=100)
    waba_id: str = Field(min_length=3, max_length=100)
    access_token: str = Field(min_length=20, max_length=5000)
    verify_token: str = Field(min_length=8, max_length=200)
    app_secret: str = Field(min_length=20, max_length=500)
    bot_id: str


class TelegramConnectInput(BaseModel):
    bot_token: str = Field(min_length=20, max_length=300)
    bot_id: str


class ChannelPatch(BaseModel):
    connected: bool | None = None
    display_name: str | None = Field(default=None, max_length=120)
    external_account_id: str | None = Field(default=None, max_length=200)


class ChannelOut(ORMModel):
    id: str
    provider: ChannelProvider
    connected: bool
    display_name: str | None
    external_account_id: str | None
    bot_id: str | None = None
    webhook_url: str | None = None
    created_at: datetime
    updated_at: datetime


class PlanInput(BaseModel):
    plan: str = Field(pattern="^(Free|Starter|Pro|Business)$")


class SubscriptionOut(ORMModel):
    id: str
    plan: str
    status: str
    billing_provider: str | None
    current_period_end: datetime | None
