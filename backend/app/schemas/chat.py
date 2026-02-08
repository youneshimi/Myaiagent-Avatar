from pydantic import BaseModel
from uuid import UUID


class SessionCreateResponse(BaseModel):
    session_id: str


class ChatRequest(BaseModel):
    session_id: str
    text: str


class ChatResponse(BaseModel):
    reply_text: str
    session_id: str
    tool_name: str | None = None
    tool_result: str | None = None
