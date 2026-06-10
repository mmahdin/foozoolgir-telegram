"""
تعریف مدل‌های دیتابیس و اتصال به SQLite
"""
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, Boolean, DateTime, ForeignKey, Text, BigInteger, func
from datetime import datetime
from typing import Optional, List
from config import settings


# ─── Engine ────────────────────────────────────────────────────────────────────
engine = create_async_engine(settings.DATABASE_URL, echo=settings.DEBUG)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


# ─── Models ────────────────────────────────────────────────────────────────────

class User(Base):
    """کاربران ربات"""
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    telegram_id: Mapped[int] = mapped_column(BigInteger, unique=True, nullable=False, index=True)
    username: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    first_name: Mapped[str] = mapped_column(String(64), nullable=False)
    last_name: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    is_blocked: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())
    last_active: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    links: Mapped[List["TrackingLink"]] = relationship("TrackingLink", back_populates="owner", foreign_keys="TrackingLink.owner_id")
    messages: Mapped[List["MessageLog"]] = relationship("MessageLog", back_populates="user")

    @property
    def full_name(self) -> str:
        if self.last_name:
            return f"{self.first_name} {self.last_name}"
        return self.first_name

    @property
    def mention(self) -> str:
        if self.username:
            return f"@{self.username}"
        return f"[{self.full_name}](tg://user?id={self.telegram_id})"


class TrackingLink(Base):
    """لینک‌های ردیابی"""
    __tablename__ = "tracking_links"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    label: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_blocked: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())
    click_count: Mapped[int] = mapped_column(Integer, default=0)
    last_clicked: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    owner: Mapped["User"] = relationship("User", back_populates="links", foreign_keys=[owner_id])
    detections: Mapped[List["Detection"]] = relationship("Detection", back_populates="link")

    @property
    def full_link(self) -> str:
        from config import settings
        return f"https://t.me/{settings.BOT_USERNAME}?start={self.code}"


class Detection(Base):
    """رکوردهای فضول‌گیری"""
    __tablename__ = "detections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    link_id: Mapped[int] = mapped_column(Integer, ForeignKey("tracking_links.id"), nullable=False)
    visitor_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    detected_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())
    notified_owner: Mapped[bool] = mapped_column(Boolean, default=False)
    notified_visitor: Mapped[bool] = mapped_column(Boolean, default=False)

    # Relationships
    link: Mapped["TrackingLink"] = relationship("TrackingLink", back_populates="detections")
    visitor: Mapped["User"] = relationship("User", foreign_keys=[visitor_id])


class MessageLog(Base):
    """لاگ پیام‌ها"""
    __tablename__ = "message_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    telegram_message_id: Mapped[int] = mapped_column(Integer, nullable=False)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    direction: Mapped[str] = mapped_column(String(4), nullable=False)  # 'in' | 'out'
    message_type: Mapped[str] = mapped_column(String(16), default="text")
    text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    file_id: Mapped[Optional[str]] = mapped_column(String(256), nullable=True)
    file_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    caption: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sent_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="messages")


class BotMessage(Base):
    """پیام‌های قابل تنظیم ربات"""
    __tablename__ = "bot_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    key: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    label: Mapped[str] = mapped_column(String(128), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(String(256), nullable=False, default="")
    variables: Mapped[str] = mapped_column(Text, default="[]")  # JSON list
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=func.now(), onupdate=func.now())


class BotLog(Base):
    """لاگ سیستمی ربات"""
    __tablename__ = "bot_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    level: Mapped[str] = mapped_column(String(8), nullable=False)  # info|warn|error|success
    message: Mapped[str] = mapped_column(Text, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    user_ref: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())


# ─── Dependency ────────────────────────────────────────────────────────────────

async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    """ساخت جداول و داده‌های اولیه"""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await _seed_bot_messages(session)
        await session.commit()


async def _seed_bot_messages(session: AsyncSession):
    """درج پیام‌های پیش‌فرض ربات"""
    from sqlalchemy import select
    result = await session.execute(select(BotMessage).limit(1))
    if result.scalar_one_or_none():
        return  # Already seeded

    default_messages = [
        BotMessage(
            key="welcome",
            label="پیام خوش‌آمدگویی",
            description="هنگام /start اول‌بار نشان داده می‌شود",
            text=(
                "👋 سلام {first_name} عزیز!\n"
                "به ربات فضولگیر تلگرام خوش اومدی! 🕵️\n\n"
                "🔗 /getlink — دریافت لینک اختصاصی\n"
                "📊 /stats — آمار لینک‌هات\n"
                "📋 /mylinks — مدیریت لینک‌ها\n"
                "❓ /help — راهنما"
            ),
            variables='["first_name","last_name","username"]'
        ),
        BotMessage(
            key="link_created",
            label="لینک ایجاد شد",
            description="پس از ساخت لینک جدید ارسال می‌شود",
            text=(
                "✅ لینک اختصاصیت ساخته شد!\n\n"
                "🔗 لینکت:\n"
                "{link}\n\n"
                "این لینک رو برای دوستات بفرست.\n"
                "هر کسی کلیک کنه، بهت خبر میدم! 👀"
            ),
            variables='["link","code","first_name"]'
        ),
        BotMessage(
            key="notify_owner",
            label="اطلاع به صاحب لینک",
            description="هنگام کلیک روی لینک برای صاحبش",
            text=(
                "🚨 یه نفر پروفایلتو چک کرد!\n\n"
                "👤 {visitor_name} {visitor_username}\n"
                "⏰ {time}\n"
                "🔗 لینک: {link_code}"
            ),
            variables='["visitor_name","visitor_username","time","link_code","owner_name"]'
        ),
        BotMessage(
            key="notify_visitor",
            label="اطلاع به بازدیدکننده",
            description="هنگام کلیک روی لینک به کلیک‌کننده",
            text=(
                "👀 {visitor_name} جان، به {owner_name} میگم که خواستی پروفایلشو چک کنی! 😏\n\n"
                "پیام به {owner_name} فرستاده شد!"
            ),
            variables='["owner_name","visitor_name","visitor_username"]'
        ),
        BotMessage(
            key="link_blocked",
            label="لینک مسدود",
            description="هنگام کلیک روی لینک مسدود",
            text="🚫 متأسفانه این لینک غیرفعال یا مسدود شده.",
            variables='[]'
        ),
        BotMessage(
            key="user_blocked",
            label="کاربر مسدود",
            description="به کاربر مسدود شده نشان داده می‌شود",
            text="🚫 حساب شما مسدود شده. برای اطلاعات بیشتر با پشتیبانی تماس بگیرید.",
            variables='[]'
        ),
        BotMessage(
            key="stats_message",
            label="آمار کاربر",
            description="هنگام /stats",
            text=(
                "📊 آمار تو {first_name}:\n\n"
                "🔗 تعداد لینک‌ها: {total_links}\n"
                "👁️ کل بازدیدها: {total_visits}\n"
                "📅 امروز: {today_visits} بازدید"
            ),
            variables='["first_name","total_links","total_visits","today_visits"]'
        ),
        BotMessage(
            key="help_message",
            label="راهنما",
            description="هنگام /help",
            text=(
                "❓ راهنمای فضولگیر تلگرام:\n\n"
                "🔹 /start — شروع\n"
                "🔹 /getlink — دریافت لینک جدید\n"
                "🔹 /mylinks — مدیریت لینک‌هات\n"
                "🔹 /stats — آمار بازدیدها\n"
                "🔹 /deletelink [کد] — حذف لینک\n"
                "🔹 /disablelink [کد] — غیرفعال کردن\n"
                "🔹 /enablelink [کد] — فعال کردن مجدد\n"
                "🔹 /help — همین راهنما"
            ),
            variables='[]'
        ),
        BotMessage(
            key="max_links_reached",
            label="حداکثر لینک",
            description="وقتی کاربر به سقف لینک رسیده",
            text=(
                "⚠️ تو قبلاً {current_count} تا لینک ساختی.\n"
                "حداکثر مجاز: {max_links} لینک.\n\n"
                "برای گرفتن لینک جدید، ابتدا یک لینک قدیمی رو حذف کن:\n"
                "/mylinks"
            ),
            variables='["current_count","max_links"]'
        ),
        BotMessage(
            key="self_click",
            label="کلیک روی لینک خودت",
            description="وقتی کاربر روی لینک خودش کلیک می‌کند",
            text=(
                "😅 داری روی لینک خودت کلیک می‌کنی!\n"
                "این لینک رو برای دیگران بفرست تا بفهمی کی فضوله 👀"
            ),
            variables='[]'
        ),
    ]

    session.add_all(default_messages)
