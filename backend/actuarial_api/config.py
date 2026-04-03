from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.5-flash"
    service_shared_secret: str = "dev-shared-secret"
    api_version: str = "v1"
    workflow_version: str = "v1"
    tool_version: str = "chain_ladder_py_v1"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()

