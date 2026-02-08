from fastapi import APIRouter

from app.services.tools.registry import registry

router = APIRouter(prefix="/tools", tags=["tools"])


@router.get("")
def list_tools():
    """List all available tools."""
    return {"tools": registry.list_all()}
