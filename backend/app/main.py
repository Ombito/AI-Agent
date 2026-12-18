from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine
from app.routers import auth, bots, knowledge, conversations, channels, billing, analytics, webhooks
from sqlalchemy import text


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Convenient for a starter project. For production, use Alembic migrations instead.
    Base.metadata.create_all(bind=engine)
    # Lightweight forward-only migration for existing PostgreSQL installations.
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE channel_connections ADD COLUMN IF NOT EXISTS bot_id VARCHAR(36) REFERENCES bots(id) ON DELETE SET NULL"))
        connection.execute(text("ALTER TABLE conversations ADD COLUMN IF NOT EXISTS external_chat_id VARCHAR(200)"))
        connection.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS external_message_id VARCHAR(200)"))
        connection.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_messages_external_message_id ON messages (external_message_id) WHERE external_message_id IS NOT NULL"))
    yield


app = FastAPI(
    title="AgentFlow API",
    description="REST API for AgentFlow chatbot workspace",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.client_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok", "service": "AgentFlow API"}


app.include_router(auth.router)
app.include_router(bots.router)
app.include_router(knowledge.router)
app.include_router(conversations.router)
app.include_router(channels.router)
app.include_router(billing.router)
app.include_router(analytics.router)
app.include_router(webhooks.router)
