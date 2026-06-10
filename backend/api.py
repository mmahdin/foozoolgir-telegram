"""
API بک‌اند فضولگیر تلگرام
FastAPI REST API برای پنل مدیریت
"""
import json
from datetime import datetime, date
from typing import Optional, List
from fastapi import FastAPI, Depends, HTTPException, Query, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update as sql_update, and_, desc, delete
from sqlalchemy.orm import selectinload
from telegram import Bot
from telegram.constants import ParseMode

from config import settings
from database import (
    get_db, init_db,
    User, TrackingLink, Detection, MessageLog, BotMessage, BotLog
)

# ─── FastAPI App ────────────────────────────────────────────────────────────────

app = FastAPI(
    title="فضولگیر تلگرام API",
    description="پنل مدیریت ربات فضولگیر",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

bot = Bot(token=settings.BOT_TOKEN)


@app.on_event("startup")
async def startup():
    await init_db()


# ─── Schemas ────────────────────────────────────────────────────────────────────

class UserOut(BaseModel):
    id: int
    telegram_id: int
    username: Optional[str]
    first_name: str
    last_name: Optional[str]
    is_blocked: bool
    created_at: datetime
    last_active: Optional[datetime]
    total_links: int = 0
    total_detections: int = 0

    class Config:
        from_attributes = True


class LinkOut(BaseModel):
    id: int
    owner_id: int
    owner_telegram_id: int
    owner_name: str
    code: str
    full_link: str
    is_active: bool
    is_blocked: bool
    created_at: datetime
    click_count: int
    last_clicked: Optional[datetime]
    label: Optional[str]

    class Config:
        from_attributes = True


class DetectionOut(BaseModel):
    id: int
    link_id: int
    link_code: str
    owner_id: int
    owner_telegram_id: int
    owner_name: str
    visitor_id: int
    visitor_telegram_id: int
    visitor_name: str
    detected_at: datetime
    notified_owner: bool
    notified_visitor: bool

    class Config:
        from_attributes = True


class MessageOut(BaseModel):
    id: int
    telegram_message_id: int
    user_id: int
    direction: str
    message_type: str
    text: Optional[str]
    file_id: Optional[str]
    caption: Optional[str]
    sent_at: datetime
    is_deleted: bool

    class Config:
        from_attributes = True


class BotMessageOut(BaseModel):
    id: int
    key: str
    label: str
    text: str
    description: str
    variables: List[str]
    updated_at: datetime

    class Config:
        from_attributes = True


class BotLogOut(BaseModel):
    id: int
    level: str
    message: str
    details: Optional[str]
    user_ref: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class StatsOut(BaseModel):
    total_users: int
    active_users: int
    blocked_users: int
    total_links: int
    active_links: int
    blocked_links: int
    total_detections: int
    detections_today: int
    messages_today: int
    bot_status: str


class SendMessageRequest(BaseModel):
    text: str
    parse_mode: Optional[str] = None


class UpdateBotMessageRequest(BaseModel):
    text: str


class CreateLinkRequest(BaseModel):
    owner_telegram_id: int
    label: Optional[str] = None


class BlockLinkRequest(BaseModel):
    is_blocked: bool


class BlockUserRequest(BaseModel):
    is_blocked: bool


# ─── Stats ──────────────────────────────────────────────────────────────────────

@app.get("/api/stats", response_model=StatsOut)
async def get_stats(db: AsyncSession = Depends(get_db)):
    total_users = (await db.execute(select(func.count(User.id)))).scalar()
    active_users = (await db.execute(select(func.count(User.id)).where(User.is_blocked == False))).scalar()
    blocked_users = (await db.execute(select(func.count(User.id)).where(User.is_blocked == True))).scalar()

    total_links = (await db.execute(select(func.count(TrackingLink.id)))).scalar()
    active_links = (await db.execute(select(func.count(TrackingLink.id)).where(
        and_(TrackingLink.is_active == True, TrackingLink.is_blocked == False)
    ))).scalar()
    blocked_links = (await db.execute(select(func.count(TrackingLink.id)).where(TrackingLink.is_blocked == True))).scalar()

    total_detections = (await db.execute(select(func.count(Detection.id)))).scalar()
    detections_today = (await db.execute(
        select(func.count(Detection.id)).where(
            func.date(Detection.detected_at) == date.today()
        )
    )).scalar()

    messages_today = (await db.execute(
        select(func.count(MessageLog.id)).where(
            func.date(MessageLog.sent_at) == date.today()
        )
    )).scalar()

    return StatsOut(
        total_users=total_users,
        active_users=active_users,
        blocked_users=blocked_users,
        total_links=total_links,
        active_links=active_links,
        blocked_links=blocked_links,
        total_detections=total_detections,
        detections_today=detections_today,
        messages_today=messages_today,
        bot_status="running",
    )


# ─── Users ──────────────────────────────────────────────────────────────────────

@app.get("/api/users", response_model=List[UserOut])
async def get_users(
    search: Optional[str] = None,
    is_blocked: Optional[bool] = None,
    page: int = 1,
    per_page: int = 50,
    db: AsyncSession = Depends(get_db),
):
    q = select(User)
    if search:
        q = q.where(
            User.first_name.contains(search) |
            User.username.contains(search) |
            User.telegram_id.cast(str).contains(search)
        )
    if is_blocked is not None:
        q = q.where(User.is_blocked == is_blocked)

    q = q.order_by(desc(User.created_at)).offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(q)
    users = result.scalars().all()

    out = []
    for u in users:
        link_count = (await db.execute(
            select(func.count(TrackingLink.id)).where(TrackingLink.owner_id == u.id)
        )).scalar()
        detection_count = (await db.execute(
            select(func.count(Detection.id))
            .join(TrackingLink, Detection.link_id == TrackingLink.id)
            .where(TrackingLink.owner_id == u.id)
        )).scalar()
        out.append(UserOut(
            **{c.name: getattr(u, c.name) for c in u.__table__.columns},
            total_links=link_count,
            total_detections=detection_count,
        ))
    return out


@app.get("/api/users/{user_id}", response_model=UserOut)
async def get_user(user_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر پیدا نشد")
    return user


@app.patch("/api/users/{user_id}/block")
async def block_user(user_id: int, req: BlockUserRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر پیدا نشد")
    user.is_blocked = req.is_blocked
    await db.commit()
    return {"success": True}


@app.delete("/api/users/{user_id}")
async def delete_user(user_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر پیدا نشد")
    await db.delete(user)
    await db.commit()
    return {"success": True}


# ─── Chat / Messages ────────────────────────────────────────────────────────────

@app.get("/api/users/{user_id}/messages", response_model=List[MessageOut])
async def get_user_messages(
    user_id: int,
    page: int = 1,
    per_page: int = 50,
    db: AsyncSession = Depends(get_db),
):
    q = (
        select(MessageLog)
        .where(MessageLog.user_id == user_id)
        .order_by(desc(MessageLog.sent_at))
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    result = await db.execute(q)
    msgs = result.scalars().all()
    return msgs[::-1]  # Reverse for chat order


@app.post("/api/users/{user_id}/send")
async def send_message_to_user(
    user_id: int,
    req: SendMessageRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر پیدا نشد")

    try:
        msg = await bot.send_message(
            chat_id=user.telegram_id,
            text=req.text,
            parse_mode=req.parse_mode or ParseMode.MARKDOWN,
        )
        log = MessageLog(
            telegram_message_id=msg.message_id,
            user_id=user.id,
            direction="out",
            message_type="text",
            text=req.text,
            sent_at=datetime.utcnow(),
        )
        db.add(log)
        await db.commit()
        return {"success": True, "message_id": msg.message_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/users/{user_id}/send-photo")
async def send_photo_to_user(
    user_id: int,
    caption: Optional[str] = None,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر پیدا نشد")

    try:
        file_bytes = await file.read()
        msg = await bot.send_photo(
            chat_id=user.telegram_id,
            photo=file_bytes,
            caption=caption,
        )
        photo_file_id = msg.photo[-1].file_id
        log = MessageLog(
            telegram_message_id=msg.message_id,
            user_id=user.id,
            direction="out",
            message_type="photo",
            file_id=photo_file_id,
            caption=caption,
            sent_at=datetime.utcnow(),
        )
        db.add(log)
        await db.commit()
        return {"success": True, "file_id": photo_file_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/messages/{message_id}")
async def delete_message(message_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(MessageLog).join(User).where(MessageLog.id == message_id)
    )
    log = result.scalar_one_or_none()
    if not log:
        raise HTTPException(status_code=404, detail="پیام پیدا نشد")

    result_user = await db.execute(select(User).where(User.id == log.user_id))
    user = result_user.scalar_one_or_none()

    # سعی در حذف پیام از تلگرام
    if user:
        try:
            await bot.delete_message(chat_id=user.telegram_id, message_id=log.telegram_message_id)
        except Exception:
            pass

    log.is_deleted = True
    await db.commit()
    return {"success": True}


# ─── Links ──────────────────────────────────────────────────────────────────────

@app.get("/api/links", response_model=List[LinkOut])
async def get_links(
    search: Optional[str] = None,
    is_blocked: Optional[bool] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    per_page: int = 50,
    db: AsyncSession = Depends(get_db),
):
    q = select(TrackingLink).options(selectinload(TrackingLink.owner))
    if search:
        q = q.where(TrackingLink.code.contains(search))
    if is_blocked is not None:
        q = q.where(TrackingLink.is_blocked == is_blocked)
    if is_active is not None:
        q = q.where(TrackingLink.is_active == is_active)

    q = q.order_by(desc(TrackingLink.created_at)).offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(q)
    links = result.scalars().all()

    out = []
    for link in links:
        out.append(LinkOut(
            id=link.id,
            owner_id=link.owner.id,
            owner_telegram_id=link.owner.telegram_id,
            owner_name=link.owner.full_name,
            code=link.code,
            full_link=link.full_link,
            is_active=link.is_active,
            is_blocked=link.is_blocked,
            created_at=link.created_at,
            click_count=link.click_count,
            last_clicked=link.last_clicked,
            label=link.label,
        ))
    return out


@app.post("/api/links", response_model=LinkOut)
async def create_link(req: CreateLinkRequest, db: AsyncSession = Depends(get_db)):
    import secrets
    result = await db.execute(select(User).where(User.telegram_id == req.owner_telegram_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر پیدا نشد")

    code = secrets.token_urlsafe(8)
    link = TrackingLink(owner_id=user.id, code=code, label=req.label)
    db.add(link)
    await db.commit()
    await db.refresh(link)

    return LinkOut(
        id=link.id,
        owner_id=user.id,
        owner_telegram_id=user.telegram_id,
        owner_name=user.full_name,
        code=link.code,
        full_link=link.full_link,
        is_active=link.is_active,
        is_blocked=link.is_blocked,
        created_at=link.created_at,
        click_count=link.click_count,
        last_clicked=link.last_clicked,
        label=link.label,
    )


@app.patch("/api/links/{link_id}/block")
async def block_link(link_id: int, req: BlockLinkRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(TrackingLink).where(TrackingLink.id == link_id))
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(status_code=404, detail="لینک پیدا نشد")
    link.is_blocked = req.is_blocked
    if req.is_blocked:
        link.is_active = False
    await db.commit()
    return {"success": True}


@app.patch("/api/links/{link_id}/toggle")
async def toggle_link(link_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(TrackingLink).where(TrackingLink.id == link_id))
    link = result.scalar_one_or_none()
    if not link or link.is_blocked:
        raise HTTPException(status_code=404, detail="لینک پیدا نشد یا مسدود است")
    link.is_active = not link.is_active
    await db.commit()
    return {"success": True, "is_active": link.is_active}


@app.delete("/api/links/{link_id}")
async def delete_link(link_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(TrackingLink).where(TrackingLink.id == link_id))
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(status_code=404, detail="لینک پیدا نشد")
    await db.delete(link)
    await db.commit()
    return {"success": True}


# ─── Detections ─────────────────────────────────────────────────────────────────

@app.get("/api/detections", response_model=List[DetectionOut])
async def get_detections(
    page: int = 1,
    per_page: int = 50,
    db: AsyncSession = Depends(get_db),
):
    q = (
        select(Detection)
        .options(
            selectinload(Detection.link).selectinload(TrackingLink.owner),
            selectinload(Detection.visitor),
        )
        .order_by(desc(Detection.detected_at))
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    result = await db.execute(q)
    detections = result.scalars().all()

    out = []
    for d in detections:
        out.append(DetectionOut(
            id=d.id,
            link_id=d.link_id,
            link_code=d.link.code,
            owner_id=d.link.owner.id,
            owner_telegram_id=d.link.owner.telegram_id,
            owner_name=d.link.owner.full_name,
            visitor_id=d.visitor.id,
            visitor_telegram_id=d.visitor.telegram_id,
            visitor_name=d.visitor.full_name,
            detected_at=d.detected_at,
            notified_owner=d.notified_owner,
            notified_visitor=d.notified_visitor,
        ))
    return out


# ─── Bot Messages ───────────────────────────────────────────────────────────────

@app.get("/api/bot-messages", response_model=List[BotMessageOut])
async def get_bot_messages(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(BotMessage).order_by(BotMessage.id))
    msgs = result.scalars().all()
    out = []
    for m in msgs:
        try:
            variables = json.loads(m.variables)
        except Exception:
            variables = []
        out.append(BotMessageOut(
            id=m.id, key=m.key, label=m.label, text=m.text,
            description=m.description, variables=variables, updated_at=m.updated_at
        ))
    return out


@app.patch("/api/bot-messages/{message_id}")
async def update_bot_message(
    message_id: int,
    req: UpdateBotMessageRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(BotMessage).where(BotMessage.id == message_id))
    msg = result.scalar_one_or_none()
    if not msg:
        raise HTTPException(status_code=404, detail="پیام پیدا نشد")
    msg.text = req.text
    msg.updated_at = datetime.utcnow()
    await db.commit()
    return {"success": True}


# ─── Logs ───────────────────────────────────────────────────────────────────────

@app.get("/api/logs", response_model=List[BotLogOut])
async def get_logs(
    level: Optional[str] = None,
    page: int = 1,
    per_page: int = 100,
    db: AsyncSession = Depends(get_db),
):
    q = select(BotLog)
    if level:
        q = q.where(BotLog.level == level)
    q = q.order_by(desc(BotLog.created_at)).offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(q)
    return result.scalars().all()


# ─── Bot Control ────────────────────────────────────────────────────────────────

@app.post("/api/bot/send-broadcast")
async def broadcast(
    req: SendMessageRequest,
    db: AsyncSession = Depends(get_db),
):
    """ارسال پیام به تمام کاربران (از پنل)"""
    result = await db.execute(select(User).where(User.is_blocked == False))
    users = result.scalars().all()

    success = fail = 0
    for u in users:
        try:
            await bot.send_message(chat_id=u.telegram_id, text=req.text, parse_mode=ParseMode.MARKDOWN)
            success += 1
        except Exception:
            fail += 1

    return {"success": success, "fail": fail, "total": len(users)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api:app", host="0.0.0.0", port=settings.API_PORT, reload=settings.DEBUG)
