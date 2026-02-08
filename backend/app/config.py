from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://aiagent:aiagent_secret@localhost:5432/aiagent"
    cors_origins: str = "http://localhost:3000,http://localhost:5173"
    
    # Optional LLM (Phase 1+)
    openai_api_key: str | None = None

    # Optional Azure Speech (Phase 3+)
    azure_speech_key: str | None = None
    azure_speech_region: str | None = None

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
