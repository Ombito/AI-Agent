from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine
from app.routers import auth, bots, knowledge, conversations, channels, billing, analytics


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Convenient for a starter project. For production, use Alembic migrations instead.
    Base.metadata.create_all(bind=engine)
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
