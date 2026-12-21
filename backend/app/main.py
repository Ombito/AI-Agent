from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine
from app.routers import auth, bots, knowledge, conversations, channels, billing, analytics, webhooks, payments
from sqlalchemy import text
from app.marketplace_catalog import seed_marketplace


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Convenient for a starter project. For production, use Alembic migrations instead.
    Base.metadata.create_all(bind=engine)
    # Lightweight forward-only migration for existing PostgreSQL installations.
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE bots ADD COLUMN IF NOT EXISTS marketplace_template_id VARCHAR(80)"))
        connection.execute(text("ALTER TABLE bots ADD COLUMN IF NOT EXISTS marketplace_image_url VARCHAR(300)"))
        connection.execute(text("ALTER TABLE knowledge_sources ADD COLUMN IF NOT EXISTS file_name VARCHAR(255)"))
        connection.execute(text("ALTER TABLE knowledge_sources ADD COLUMN IF NOT EXISTS mime_type VARCHAR(120)"))
        connection.execute(text("ALTER TABLE knowledge_sources ADD COLUMN IF NOT EXISTS file_data BYTEA"))
        connection.execute(text("ALTER TABLE marketplace_templates ADD COLUMN IF NOT EXISTS image_url VARCHAR(300) NOT NULL DEFAULT ''"))
        connection.execute(text("ALTER TABLE marketplace_templates ADD COLUMN IF NOT EXISTS price_amount NUMERIC(10,2) NOT NULL DEFAULT 0"))
        connection.execute(text("ALTER TABLE marketplace_templates ADD COLUMN IF NOT EXISTS currency VARCHAR(3) NOT NULL DEFAULT 'USD'"))
        connection.execute(text("ALTER TABLE marketplace_templates ADD COLUMN IF NOT EXISTS billing_period VARCHAR(20) NOT NULL DEFAULT 'free'"))
        connection.execute(text("ALTER TABLE marketplace_templates ADD COLUMN IF NOT EXISTS compute_class VARCHAR(20) NOT NULL DEFAULT 'basic'"))
        connection.execute(text("ALTER TABLE marketplace_templates ADD COLUMN IF NOT EXISTS usage_price_per_1k NUMERIC(10,4) NOT NULL DEFAULT 0"))
        connection.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_user_marketplace_template ON bots (user_id, marketplace_template_id) WHERE marketplace_template_id IS NOT NULL"))
        connection.execute(text("ALTER TABLE channel_connections ADD COLUMN IF NOT EXISTS bot_id VARCHAR(36) REFERENCES bots(id) ON DELETE SET NULL"))
        connection.execute(text("ALTER TABLE conversations ADD COLUMN IF NOT EXISTS external_chat_id VARCHAR(200)"))
        connection.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS external_message_id VARCHAR(200)"))
        connection.execute(text("CREATE INDEX IF NOT EXISTS ix_payments_user_id ON payments (user_id)"))
        connection.execute(text("CREATE INDEX IF NOT EXISTS ix_payments_status ON payments (status)"))
        connection.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_messages_external_message_id ON messages (external_message_id) WHERE external_message_id IS NOT NULL"))
    from app.database import SessionLocal
    db = SessionLocal()
    try:
        seed_marketplace(db)
    finally:
        db.close()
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
app.include_router(payments.router)
