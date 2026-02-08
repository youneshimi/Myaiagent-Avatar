from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import health, sessions, chat, tools, speech
from app.config import settings
from app.database import init_db
# Import models so SQLAlchemy detects them for table creation
from app.models import message, session  # noqa: F401
# Register tools on startup
from app.services.tools.registry import registry
from app.services.tools.demo_tools import GetTimeTool, CalculatorAddTool


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database and register tools on startup."""
    await init_db()
    # Register demo tools
    registry.register(GetTimeTool())
    registry.register(CalculatorAddTool())
    yield


app = FastAPI(
    title="AI Agent API",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS: allow demo origins + custom via env
cors_origins = settings.cors_origins.split(",") if settings.cors_origins else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["health"])
app.include_router(sessions.router, tags=["sessions"])
app.include_router(chat.router, tags=["chat"])
app.include_router(tools.router, tags=["tools"])
app.include_router(speech.router, tags=["speech"])
