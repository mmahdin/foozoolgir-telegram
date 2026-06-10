"""
تنظیمات اصلی پروژه فضولگیر تلگرام
"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # ربات تلگرام
    BOT_TOKEN: str = "YOUR_BOT_TOKEN_HERE"
    BOT_USERNAME: str = "foozoolgir_bot"
    ADMIN_TELEGRAM_ID: int = 0

    # سرور
    API_BASE_URL: str = "http://localhost:8000"
    API_PORT: int = 8000
    DEBUG: bool = True

    # امنیت
    SECRET_KEY: str = "change-this-secret-key-in-production"

    # دیتابیس
    DATABASE_URL: str = "sqlite+aiosqlite:///./foozoolgir.db"

    # وب‌هوک
    WEBHOOK_URL: Optional[str] = None

    # محدودیت‌ها
    MAX_LINKS_PER_USER: int = 10

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
