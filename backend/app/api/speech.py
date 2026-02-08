import httpx
from fastapi import APIRouter, HTTPException

from app.config import settings

router = APIRouter(prefix="/speech", tags=["speech"])

# Azure token validity: 10 minutes
AZURE_TOKEN_EXPIRES_IN = 600


@router.get("/token")
def get_speech_token():
    """
    Return a short-lived Azure Speech token for browser STT.
    Never returns the subscription key; only token, region, expires_in.
    """
    if not settings.azure_speech_key or not settings.azure_speech_region:
        raise HTTPException(
            status_code=503,
            detail="Speech service not configured (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION)",
        )
    url = (
        f"https://{settings.azure_speech_region}.api.cognitive.microsoft.com"
        "/sts/v1.0/issueToken"
    )
    headers = {"Ocp-Apim-Subscription-Key": settings.azure_speech_key}
    try:
        with httpx.Client() as client:
            resp = client.post(url, headers=headers, timeout=10.0)
            resp.raise_for_status()
            token = resp.text
    except httpx.HTTPError as e:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to obtain speech token: {str(e)}",
        )
    return {
        "token": token,
        "region": settings.azure_speech_region,
        "expires_in": AZURE_TOKEN_EXPIRES_IN,
    }
