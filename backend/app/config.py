from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


class Settings(BaseSettings):
    database_url: str
    jwt_secret: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    client_origin: str = "https://ai-agent-three-sandy.vercel.app"
    public_base_url: str = ""
    channel_encryption_key: str = ""
    openai_api_key: str = ""
    openai_model: str = "gpt-4.1-mini"
    meta_graph_version: str = "v27.0"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
