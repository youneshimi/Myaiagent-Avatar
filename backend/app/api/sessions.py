from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.session import Session
from app.schemas.chat import SessionCreateResponse

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.post("", response_model=SessionCreateResponse)
async def create_session(db: AsyncSession = Depends(get_db)) -> SessionCreateResponse:
    """Create a new chat session."""
    session = Session()
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return SessionCreateResponse(session_id=str(session.id))
