from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from app.database import get_db
from app.models.session import Session
from app.models.message import Message
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.llm import get_llm_reply

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat(
    request: ChatRequest, db: AsyncSession = Depends(get_db)
) -> ChatResponse:
    """Send a message and get assistant reply (with optional tool calling)."""
    try:
        session_uuid = UUID(request.session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session_id format")
    
    # Verify session exists
    session = await db.get(Session, session_uuid)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Save user message
    user_msg = Message(
        session_id=session_uuid,
        role="user",
        text=request.text,
    )
    db.add(user_msg)
    
    # Get LLM reply with optional tool calling
    context = {"session_id": str(session_uuid), "user_message": request.text}
    reply_text, tool_name, tool_result = await get_llm_reply(request.text, context)
    
    # Save tool call if tool was used
    if tool_name and tool_result:
        tool_msg = Message(
            session_id=session_uuid,
            role="tool",
            text=f"Tool call: {tool_name}",
            tool_name=tool_name,
            tool_result=tool_result,
        )
        db.add(tool_msg)
    
    # Save assistant message
    assistant_msg = Message(
        session_id=session_uuid,
        role="assistant",
        text=reply_text,
    )
    db.add(assistant_msg)
    
    await db.commit()
    
    return ChatResponse(
        reply_text=reply_text,
        session_id=request.session_id,
        tool_name=tool_name,
        tool_result=tool_result,
    )
