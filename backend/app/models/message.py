from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
import uuid

from app.database import Base


class Message(Base):
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # "user", "assistant", or "tool"
    text = Column(Text, nullable=False)
    tool_name = Column(String(100), nullable=True)  # Name of tool if role="tool"
    tool_result = Column(Text, nullable=True)  # Tool execution result
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
