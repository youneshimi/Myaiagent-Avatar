from fastapi import APIRouter

router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
def get_health() -> dict:
    """Health check for load balancers and monitoring."""
    return {"status": "ok", "service": "ai-agent-backend"}
