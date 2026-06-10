"""
ربات تلگرام فضولگیر
هسته اصلی ربات با python-telegram-bot
"""
import asyncio
import secrets
import logging
import json
from datetime import datetime, date
from typing import Optional

from telegram import (
    Update, InlineKeyboardMarkup, InlineKeyboardButton,
    InputMediaPhoto, InputMediaVideo, InputMediaDocument
)
from telegram.ext import (
    Application, CommandHandler, MessageHandler, CallbackQueryHandler,
    ContextTypes, filters
)
from telegram.constants import ParseMode
from sqlalchemy import select, func, update as sql_update, and_
from sqlalchemy.orm import selectinload

from config import settings
from database import (
    AsyncSessionLocal, init_db,
    User, TrackingLink, Detection, MessageLog, BotMessage, BotLog
)

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO
)
logger = logging.getLogger(__name__)


# ─── Helpers ───────────────────────────────────────────────────────────────────

async def get_or_create_user(session, telegram_user) -> User:
    """گرفتن یا ساختن کاربر در دیتابیس"""
    result = await session.execute(
        select(User).where(User.telegram_id == telegram_user.id)
    )
    user = result.scalar_one_or_none()
    if not user:
        user = User(
            telegram_id=telegram_user.id,
            username=telegram_user.username,
            first_name=telegram_user.first_name or "",
            last_name=telegram_user.last_name,
            created_at=datetime.utcnow(),
        )
        session.add(user)
        await session.flush()
    else:
        # بروزرسانی اطلاعات
        user.username = telegram_user.username
        user.first_name = telegram_user.first_name or ""
        user.last_name = telegram_user.last_name
        user.last_active = datetime.utcnow()
    return user


async def get_bot_message(session, key: str, **kwargs) -> str:
    """گرفتن پیام ربات و جایگزاری متغیرها"""
    result = await session.execute(
        select(BotMessage).where(BotMessage.key == key)
    )
    msg = result.scalar_one_or_none()
    if not msg:
        return f"[پیام {key} پیدا نشد]"
    text = msg.text
    for k, v in kwargs.items():
        text = text.replace("{" + k + "}", str(v) if v else "")
    return text


async def log_message(session, user: User, telegram_msg_id: int, direction: str,
                      msg_type: str = "text", text: str = None,
                      file_id: str = None, caption: str = None):
    """لاگ کردن پیام"""
    log = MessageLog(
        telegram_message_id=telegram_msg_id,
        user_id=user.id,
        direction=direction,
        message_type=msg_type,
        text=text,
        file_id=file_id,
        caption=caption,
        sent_at=datetime.utcnow(),
    )
    session.add(log)


async def add_bot_log(session, level: str, message: str, details: str = None, user_ref: str = None):
    """افزودن لاگ سیستمی"""
    entry = BotLog(level=level, message=message, details=details, user_ref=user_ref)
    session.add(entry)


# ─── Commands ──────────────────────────────────────────────────────────────────

async def cmd_start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """هندلر /start"""
    telegram_user = update.effective_user
    args = context.args  # پارامتر start (کد لینک)

    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        await session.commit()

        if user.is_blocked:
            text = await get_bot_message(session, "user_blocked")
            await update.message.reply_text(text)
            return

        if args:
            # کلیک روی لینک اختصاصی
            await handle_link_click(update, context, session, user, args[0])
        else:
            # شروع معمولی
            is_new = user.created_at.date() == date.today()
            if is_new:
                text = await get_bot_message(
                    session, "welcome",
                    first_name=user.first_name,
                    last_name=user.last_name or "",
                    username=f"@{user.username}" if user.username else "",
                )
            else:
                text = f"👋 سلام {user.first_name}! دوباره خوش اومدی.\n\n/help برای راهنما"

            await log_message(session, user, update.message.message_id, "in", text="/start")
            msg = await update.message.reply_text(text, parse_mode=ParseMode.MARKDOWN)
            await log_message(session, user, msg.message_id, "out", text=text)
            await session.commit()

        await add_bot_log(session, "info", f"کاربر {user.full_name} /start زد",
                          user_ref=user.username)
        await session.commit()


async def handle_link_click(update: Update, context: ContextTypes.DEFAULT_TYPE,
                             session, visitor: User, code: str):
    """پردازش کلیک روی لینک ردیابی"""
    # پیدا کردن لینک
    result = await session.execute(
        select(TrackingLink)
        .where(TrackingLink.code == code)
        .options(selectinload(TrackingLink.owner))
    )
    link = result.scalar_one_or_none()

    if not link:
        await update.message.reply_text("❌ لینک معتبر نیست.")
        return

    if link.is_blocked or not link.is_active:
        text = await get_bot_message(session, "link_blocked")
        await update.message.reply_text(text)
        return

    owner = link.owner

    # آیا کاربر روی لینک خودش کلیک کرده؟
    if owner.telegram_id == visitor.telegram_id:
        text = await get_bot_message(session, "self_click")
        await update.message.reply_text(text)
        return

    # ثبت detection
    detection = Detection(
        link_id=link.id,
        visitor_id=visitor.id,
        detected_at=datetime.utcnow(),
    )
    session.add(detection)

    # بروزرسانی آمار لینک
    link.click_count += 1
    link.last_clicked = datetime.utcnow()

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M")

    # پیام به بازدیدکننده
    visitor_text = await get_bot_message(
        session, "notify_visitor",
        owner_name=owner.full_name,
        visitor_name=visitor.full_name,
        visitor_username=f"@{visitor.username}" if visitor.username else "",
    )
    await update.message.reply_text(visitor_text, parse_mode=ParseMode.MARKDOWN)

    # پیام به صاحب لینک
    owner_text = await get_bot_message(
        session, "notify_owner",
        visitor_name=visitor.full_name,
        visitor_username=f"@{visitor.username}" if visitor.username else "",
        time=now_str,
        link_code=code,
        owner_name=owner.full_name,
    )
    try:
        await context.bot.send_message(
            chat_id=owner.telegram_id,
            text=owner_text,
            parse_mode=ParseMode.MARKDOWN,
        )
        detection.notified_owner = True
    except Exception as e:
        logger.warning(f"نتوانستم به {owner.telegram_id} اطلاع بدم: {e}")

    detection.notified_visitor = True

    await add_bot_log(
        session, "success",
        f"{visitor.full_name} پروفایل {owner.full_name} رو چک کرد",
        details=f"link={code}",
        user_ref=visitor.username,
    )
    await session.commit()


async def cmd_getlink(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/getlink - دریافت لینک اختصاصی"""
    telegram_user = update.effective_user

    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        await session.commit()

        if user.is_blocked:
            await update.message.reply_text("🚫 حساب شما مسدود است.")
            return

        # شمردن لینک‌های فعلی
        result = await session.execute(
            select(func.count()).where(
                and_(TrackingLink.owner_id == user.id, TrackingLink.is_blocked == False)
            )
        )
        current_count = result.scalar()

        if current_count >= settings.MAX_LINKS_PER_USER:
            text = await get_bot_message(
                session, "max_links_reached",
                current_count=current_count,
                max_links=settings.MAX_LINKS_PER_USER,
            )
            await update.message.reply_text(text)
            return

        # ساخت لینک جدید
        code = secrets.token_urlsafe(8)
        link = TrackingLink(owner_id=user.id, code=code)
        session.add(link)
        await session.flush()

        text = await get_bot_message(
            session, "link_created",
            link=link.full_link,
            code=code,
            first_name=user.first_name,
        )

        await log_message(session, user, update.message.message_id, "in", text="/getlink")
        msg = await update.message.reply_text(text, parse_mode=ParseMode.MARKDOWN)
        await log_message(session, user, msg.message_id, "out", text=text)

        await add_bot_log(session, "success", f"{user.full_name} لینک جدید گرفت", details=f"code={code}", user_ref=user.username)
        await session.commit()


async def cmd_mylinks(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/mylinks - مشاهده لینک‌ها"""
    telegram_user = update.effective_user

    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        await session.commit()

        if user.is_blocked:
            await update.message.reply_text("🚫 حساب شما مسدود است.")
            return

        result = await session.execute(
            select(TrackingLink)
            .where(and_(TrackingLink.owner_id == user.id, TrackingLink.is_blocked == False))
            .order_by(TrackingLink.created_at.desc())
        )
        links = result.scalars().all()

        if not links:
            await update.message.reply_text("❌ هنوز لینکی نداری!\n\n/getlink برای ساخت لینک")
            return

        text = f"🔗 لینک‌های تو ({len(links)} عدد):\n\n"
        for i, link in enumerate(links, 1):
            status = "✅" if link.is_active else "⏸️"
            text += (
                f"{i}. {status} `{link.code}`\n"
                f"   👁️ {link.click_count} کلیک\n"
                f"   {link.full_link}\n\n"
            )

        keyboard = [[InlineKeyboardButton("🔗 لینک جدید", callback_data="new_link")]]
        reply_markup = InlineKeyboardMarkup(keyboard)
        await update.message.reply_text(text, parse_mode=ParseMode.MARKDOWN, reply_markup=reply_markup)
        await session.commit()


async def cmd_deletelink(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/deletelink [code] - حذف لینک"""
    telegram_user = update.effective_user
    if not context.args:
        await update.message.reply_text("❌ استفاده: /deletelink [کد_لینک]")
        return

    code = context.args[0].strip()
    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)

        result = await session.execute(
            select(TrackingLink).where(
                and_(TrackingLink.code == code, TrackingLink.owner_id == user.id)
            )
        )
        link = result.scalar_one_or_none()

        if not link:
            await update.message.reply_text(f"❌ لینک `{code}` پیدا نشد یا مال تو نیست.", parse_mode=ParseMode.MARKDOWN)
            return

        await session.delete(link)
        await session.commit()
        await update.message.reply_text(f"🗑️ لینک `{code}` حذف شد.", parse_mode=ParseMode.MARKDOWN)


async def cmd_disablelink(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/disablelink [code] - غیرفعال کردن"""
    await _toggle_link(update, context, active=False)


async def cmd_enablelink(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/enablelink [code] - فعال کردن"""
    await _toggle_link(update, context, active=True)


async def _toggle_link(update, context, active: bool):
    telegram_user = update.effective_user
    if not context.args:
        cmd = "enablelink" if active else "disablelink"
        await update.message.reply_text(f"❌ استفاده: /{cmd} [کد_لینک]")
        return

    code = context.args[0].strip()
    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        result = await session.execute(
            select(TrackingLink).where(
                and_(TrackingLink.code == code, TrackingLink.owner_id == user.id, TrackingLink.is_blocked == False)
            )
        )
        link = result.scalar_one_or_none()
        if not link:
            await update.message.reply_text(f"❌ لینک `{code}` پیدا نشد.", parse_mode=ParseMode.MARKDOWN)
            return

        link.is_active = active
        await session.commit()
        status = "✅ فعال" if active else "⏸️ غیرفعال"
        await update.message.reply_text(f"لینک `{code}` {status} شد.", parse_mode=ParseMode.MARKDOWN)


async def cmd_stats(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/stats - آمار کاربر"""
    telegram_user = update.effective_user

    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        await session.commit()

        if user.is_blocked:
            await update.message.reply_text("🚫 حساب شما مسدود است.")
            return

        # تعداد لینک‌ها
        link_count_res = await session.execute(
            select(func.count()).where(TrackingLink.owner_id == user.id)
        )
        total_links = link_count_res.scalar()

        # کل کلیک‌ها
        click_res = await session.execute(
            select(func.sum(TrackingLink.click_count)).where(TrackingLink.owner_id == user.id)
        )
        total_visits = click_res.scalar() or 0

        # کلیک‌های امروز
        today_res = await session.execute(
            select(func.count(Detection.id))
            .join(TrackingLink, Detection.link_id == TrackingLink.id)
            .where(
                and_(
                    TrackingLink.owner_id == user.id,
                    func.date(Detection.detected_at) == date.today()
                )
            )
        )
        today_visits = today_res.scalar() or 0

        text = await get_bot_message(
            session, "stats_message",
            first_name=user.first_name,
            total_links=total_links,
            total_visits=total_visits,
            today_visits=today_visits,
        )
        await update.message.reply_text(text)
        await session.commit()


async def cmd_help(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/help - راهنما"""
    async with AsyncSessionLocal() as session:
        text = await get_bot_message(session, "help_message")
    await update.message.reply_text(text)


async def handle_text(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """هندلر پیام‌های متنی معمولی"""
    telegram_user = update.effective_user

    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        await session.commit()

        if user.is_blocked:
            return

        await log_message(
            session, user,
            update.message.message_id, "in",
            text=update.message.text,
        )
        await session.commit()


async def handle_photo(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """هندلر عکس"""
    telegram_user = update.effective_user
    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        photo = update.message.photo[-1]  # بزرگ‌ترین سایز
        await log_message(
            session, user,
            update.message.message_id, "in",
            msg_type="photo",
            file_id=photo.file_id,
            caption=update.message.caption,
        )
        await session.commit()


async def handle_video(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """هندلر ویدئو"""
    telegram_user = update.effective_user
    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        video = update.message.video
        await log_message(
            session, user,
            update.message.message_id, "in",
            msg_type="video",
            file_id=video.file_id,
            caption=update.message.caption,
        )
        await session.commit()


async def handle_document(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """هندلر داکیومنت"""
    telegram_user = update.effective_user
    async with AsyncSessionLocal() as session:
        user = await get_or_create_user(session, telegram_user)
        doc = update.message.document
        await log_message(
            session, user,
            update.message.message_id, "in",
            msg_type="document",
            file_id=doc.file_id,
            caption=update.message.caption,
        )
        await session.commit()


async def callback_handler(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """هندلر Inline Keyboard"""
    query = update.callback_query
    await query.answer()

    if query.data == "new_link":
        context.args = []
        await cmd_getlink(update, context)


# ─── Admin Commands ─────────────────────────────────────────────────────────────

async def cmd_admin_broadcast(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/broadcast [text] - ارسال پیام به همه (فقط ادمین)"""
    if update.effective_user.id != settings.ADMIN_TELEGRAM_ID:
        return

    if not context.args:
        await update.message.reply_text("استفاده: /broadcast [پیام]")
        return

    text = " ".join(context.args)
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(User).where(and_(User.is_blocked == False))
        )
        users = result.scalars().all()

    success = fail = 0
    for u in users:
        try:
            await context.bot.send_message(chat_id=u.telegram_id, text=text)
            success += 1
        except Exception:
            fail += 1
        await asyncio.sleep(0.05)  # rate limit

    await update.message.reply_text(f"✅ ارسال شد: {success}\n❌ شکست: {fail}")


async def cmd_admin_block(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/block [telegram_id] - مسدود کردن (ادمین)"""
    if update.effective_user.id != settings.ADMIN_TELEGRAM_ID:
        return
    if not context.args:
        await update.message.reply_text("استفاده: /block [telegram_id]")
        return

    try:
        tid = int(context.args[0])
    except ValueError:
        await update.message.reply_text("❌ ID نامعتبر")
        return

    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.telegram_id == tid))
        user = result.scalar_one_or_none()
        if not user:
            await update.message.reply_text("❌ کاربر پیدا نشد")
            return
        user.is_blocked = True
        await session.commit()
    await update.message.reply_text(f"🚫 کاربر {tid} مسدود شد.")


async def cmd_admin_unblock(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/unblock [telegram_id] - رفع مسدودی (ادمین)"""
    if update.effective_user.id != settings.ADMIN_TELEGRAM_ID:
        return
    if not context.args:
        await update.message.reply_text("استفاده: /unblock [telegram_id]")
        return

    try:
        tid = int(context.args[0])
    except ValueError:
        await update.message.reply_text("❌ ID نامعتبر")
        return

    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.telegram_id == tid))
        user = result.scalar_one_or_none()
        if not user:
            await update.message.reply_text("❌ کاربر پیدا نشد")
            return
        user.is_blocked = False
        await session.commit()
    await update.message.reply_text(f"✅ مسدودی کاربر {tid} برداشته شد.")


# ─── Main ───────────────────────────────────────────────────────────────────────

async def post_init(application: Application):
    """اجرا بعد از init"""
    await init_db()
    logger.info("✅ دیتابیس آماده شد")
    if settings.ADMIN_TELEGRAM_ID:
        try:
            await application.bot.send_message(
                chat_id=settings.ADMIN_TELEGRAM_ID,
                text="🟢 ربات فضولگیر راه‌اندازی شد!"
            )
        except Exception:
            pass


def main():
    app = (
        Application.builder()
        .token(settings.BOT_TOKEN)
        .post_init(post_init)
        .build()
    )

    # Commands
    app.add_handler(CommandHandler("start", cmd_start))
    app.add_handler(CommandHandler("getlink", cmd_getlink))
    app.add_handler(CommandHandler("mylinks", cmd_mylinks))
    app.add_handler(CommandHandler("deletelink", cmd_deletelink))
    app.add_handler(CommandHandler("disablelink", cmd_disablelink))
    app.add_handler(CommandHandler("enablelink", cmd_enablelink))
    app.add_handler(CommandHandler("stats", cmd_stats))
    app.add_handler(CommandHandler("help", cmd_help))

    # Admin commands
    app.add_handler(CommandHandler("broadcast", cmd_admin_broadcast))
    app.add_handler(CommandHandler("block", cmd_admin_block))
    app.add_handler(CommandHandler("unblock", cmd_admin_unblock))

    # Media handlers
    app.add_handler(MessageHandler(filters.PHOTO, handle_photo))
    app.add_handler(MessageHandler(filters.VIDEO, handle_video))
    app.add_handler(MessageHandler(filters.Document.ALL, handle_document))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_text))

    # Callback
    app.add_handler(CallbackQueryHandler(callback_handler))

    if settings.WEBHOOK_URL:
        logger.info(f"🌐 Webhook mode: {settings.WEBHOOK_URL}")
        app.run_webhook(
            listen="0.0.0.0",
            port=settings.API_PORT,
            url_path=settings.BOT_TOKEN,
            webhook_url=f"{settings.WEBHOOK_URL}/{settings.BOT_TOKEN}",
        )
    else:
        logger.info("📡 Polling mode...")
        app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
