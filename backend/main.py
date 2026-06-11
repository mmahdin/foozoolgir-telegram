"""
Main FastAPI server — Telegram bot with full management panel.
"""
import asyncio
import logging
import os
import json
from contextlib import asynccontextmanager
from typing import Optional, List

from fastapi import FastAPI, HTTPException, BackgroundTasks, Request, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

import telegram_api
import bot_handler
import polling
import storage
from config import BOT_USERNAME, PROFILE_PHOTOS_DIR, BOT_TOKEN, HOST, PORT, FRONTEND_URL

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────
#  Lifespan
# ─────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    if BOT_TOKEN:
        logger.info("[App] Starting bot polling...")
        poll_task = asyncio.create_task(polling.start_polling())
    else:
        logger.warning("[App] BOT_TOKEN not set! Polling disabled.")
        poll_task = None

    yield

    if poll_task:
        polling.stop_polling()
        poll_task.cancel()
        try:
            await poll_task
        except asyncio.CancelledError:
            pass


# ─────────────────────────────────────────────────────────
#  App
# ─────────────────────────────────────────────────────────

app = FastAPI(
    title="Telegram Bot Manager",
    description="Full-featured Telegram bot management with private links, chat, and more.",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────────────────
#  Webhook
# ─────────────────────────────────────────────────────────

@app.post("/webhook")
async def webhook_endpoint(request: Request):
    try:
        update = await request.json()
        asyncio.create_task(bot_handler.handle_update(update))
        return {"ok": True}
    except Exception as e:
        logger.error(f"[Webhook] Error: {e}")
        return {"ok": False}


# ─────────────────────────────────────────────────────────
#  Pydantic Models
# ─────────────────────────────────────────────────────────

class CreateLinkRequest(BaseModel):
    name: str
    label: Optional[str] = ""


class SetWebhookRequest(BaseModel):
    webhook_url: str


class SendMessageRequest(BaseModel):
    text: str


class UpdateBotMessageRequest(BaseModel):
    text: str


class SetSpecialMessageRequest(BaseModel):
    user_id: int
    key: str
    text: str


class UpdateSettingsRequest(BaseModel):
    bot_token: Optional[str] = None
    bot_username: Optional[str] = None


class BlockLinkRequest(BaseModel):
    name: str
    reason: Optional[str] = ""


class AddBotMessageRequest(BaseModel):
    key: str
    title: str
    description: str
    text: str
    variables: Optional[List[str]] = None


# ─────────────────────────────────────────────────────────
#  API — Links
# ─────────────────────────────────────────────────────────

@app.get("/api/links")
def get_links():
    links = storage.load_links()
    result = []
    link_map = storage.load_link_map()
    user_token_map = {str(uid): token for token, uid in link_map.items()}

    for name, info in links.items():
        deep_link = (
            f"https://t.me/{BOT_USERNAME}?start={name}"
            if BOT_USERNAME
            else f"t.me/BOT_USERNAME?start={name}"
        )
        result.append({**info, "deep_link": deep_link})
    return {"links": result}


@app.post("/api/links")
def create_link(req: CreateLinkRequest):
    name = req.name.strip().lower()
    if not name:
        raise HTTPException(status_code=400, detail="Link name cannot be empty")

    import re
    if not re.match(r'^[a-zA-Z0-9_\-]+$', name):
        raise HTTPException(
            status_code=400,
            detail="Link name can only contain English letters, numbers, hyphens, and underscores"
        )

    result = storage.create_link(name, req.label)
    if "error" in result:
        raise HTTPException(status_code=409, detail=result["error"])

    deep_link = (
        f"https://t.me/{BOT_USERNAME}?start={name}"
        if BOT_USERNAME
        else f"t.me/BOT_USERNAME?start={name}"
    )
    return {**result, "deep_link": deep_link}


@app.delete("/api/links/{name}")
def delete_link(name: str):
    success = storage.delete_link(name)
    if not success:
        raise HTTPException(status_code=404, detail="Link not found")
    return {"ok": True, "message": f"Link '{name}' deleted"}


@app.get("/api/links/{name}/visitors")
def get_link_visitors(name: str):
    links = storage.load_links()
    if name not in links:
        raise HTTPException(status_code=404, detail="Link not found")

    link_info = links[name]
    visitor_ids = link_info.get("visitors", [])

    visitors = []
    for uid in visitor_ids:
        user = storage.load_user(uid)
        if user:
            visitors.append(user)

    return {
        "link_name": name,
        "click_count": link_info.get("click_count", 0),
        "visitors": visitors,
    }


@app.post("/api/links/block")
def block_link(req: BlockLinkRequest):
    """Block a link to prevent future clicks."""
    result = storage.block_link_entry(req.name, req.reason)
    if "error" in result:
        raise HTTPException(status_code=409, detail=result["error"])
    return {"ok": True, "message": f"Link '{req.name}' blocked"}


@app.post("/api/links/unblock")
def unblock_link(req: BlockLinkRequest):
    """Unblock a link."""
    success = storage.unblock_link_entry(req.name)
    if not success:
        raise HTTPException(status_code=404, detail="Link not found in blocked list")
    return {"ok": True, "message": f"Link '{req.name}' unblocked"}


@app.get("/api/links/blocked")
def get_blocked_links():
    blocked = storage.load_blocked_links()
    return {"blocked_links": list(blocked.values())}


# ─────────────────────────────────────────────────────────
#  API — Users
# ─────────────────────────────────────────────────────────

@app.get("/api/users")
def get_users():
    users = storage.load_all_users()
    return {"users": users}


@app.get("/api/users/{user_id}")
def get_user(user_id: int):
    user = storage.load_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@app.get("/api/users/{user_id}/messages")
def get_user_messages(user_id: int):
    messages = storage.load_messages(user_id)
    return {"messages": messages}


@app.get("/api/users/{user_id}/sent-messages")
def get_user_sent_messages(user_id: int):
    sent = storage.get_user_sent_messages(user_id)
    return {"sent_messages": sent}


@app.post("/api/users/{user_id}/send-message")
async def send_message_to_user(user_id: int, req: SendMessageRequest):
    user = storage.load_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    try:
        result = await telegram_api.send_message(user_id, req.text)
        message_id = result.get("message_id", 0) if isinstance(result, dict) else 0
        entry = storage.add_sent_message(user_id, message_id, req.text, source="panel")
        return {"sent_message": entry}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error sending message: {str(e)}")


@app.post("/api/users/{user_id}/send-photo")
async def send_photo_to_user(
    user_id: int,
    caption: str = "",
    photo_file: UploadFile = File(None),
):
    """Send a photo message to a user."""
    user = storage.load_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if not photo_file:
        raise HTTPException(status_code=400, detail="Photo file is required")

    try:
        # Save the uploaded file temporarily
        os.makedirs(storage.MEDIA_DIR, exist_ok=True)
        temp_path = os.path.join(storage.MEDIA_DIR, f"temp_{user_id}_{photo_file.filename}")
        with open(temp_path, "wb") as f:
            content = await photo_file.read()
            f.write(content)

        # Send the photo via Telegram
        result = await telegram_api.send_photo(user_id, temp_path, caption=caption)
        message_id = result.get("message_id", 0) if isinstance(result, dict) else 0

        # Store the sent message
        entry = storage.add_sent_message(
            user_id, message_id, caption or "[Photo]", source="panel"
        )

        # Clean up temp file
        if os.path.exists(temp_path):
            os.remove(temp_path)

        return {"sent_message": entry}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error sending photo: {str(e)}")


@app.delete("/api/users/{user_id}/block")
def block_user_api(user_id: int):
    """Block a user from using the bot."""
    success = storage.block_user(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True, "message": f"User {user_id} blocked"}


@app.delete("/api/users/{user_id}/unblock")
def unblock_user_api(user_id: int):
    """Unblock a user."""
    success = storage.unblock_user(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True, "message": f"User {user_id} unblocked"}


@app.delete("/api/users/{user_id}")
def delete_user_api(user_id: int):
    """Delete a user."""
    success = storage.delete_user(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True, "message": f"User {user_id} deleted"}


@app.get("/api/users/{user_id}/photo")
def get_user_photo(user_id: int):
    user = storage.load_user(user_id)
    if user and user.get("profile_photo_path"):
        path = user["profile_photo_path"]
        if os.path.exists(path):
            return FileResponse(path)
    raise HTTPException(status_code=404, detail="Profile photo not found")


@app.get("/api/users/{user_id}/link")
def get_user_link(user_id: int):
    """Get or create a user's private link."""
    user = storage.load_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    token = storage.get_or_create_user_token(user_id, user.get("first_name", ""))
    deep_link = (
        f"https://t.me/{BOT_USERNAME}?start={token}"
        if BOT_USERNAME
        else f"t.me/BOT_USERNAME?start={token}"
    )
    return {"token": token, "deep_link": deep_link}


@app.delete("/api/users/{user_id}/link")
def revoke_user_link(user_id: int):
    """Revoke a user's private link."""
    success = storage.revoke_user_token(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User has no link to revoke")
    return {"ok": True, "message": "Link revoked"}


@app.delete("/api/users/{user_id}/messages/{message_id}")
async def delete_user_message(user_id: int, message_id: int):
    """Delete a user's message."""
    user = storage.load_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Delete from storage
    success = storage.delete_user_message(user_id, message_id)

    # Try to delete from Telegram
    try:
        await telegram_api.delete_message(user_id, message_id)
    except Exception as e:
        logger.warning(f"[API] Could not delete from Telegram: {e}")

    if not success:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"ok": True, "message": "Message deleted"}


# ─────────────────────────────────────────────────────────
#  API — Sent Messages
# ─────────────────────────────────────────────────────────

@app.delete("/api/sent-messages/{entry_id}")
async def delete_sent_message(entry_id: str):
    sent = storage.load_sent_messages()
    if entry_id not in sent:
        raise HTTPException(status_code=404, detail="Message not found")

    entry = sent[entry_id]
    if not entry.get("deleted"):
        try:
            await telegram_api.delete_message(entry["user_id"], entry["message_id"])
        except Exception as e:
            logger.warning(f"[API] Could not delete from Telegram: {e}")

    storage.mark_sent_message_deleted(entry_id)
    return {"ok": True}


# ─────────────────────────────────────────────────────────
#  API — Stats
# ─────────────────────────────────────────────────────────

@app.get("/api/stats")
def get_stats():
    users = storage.load_all_users()
    links = storage.load_links()
    link_map = storage.load_link_map()
    sent = storage.load_sent_messages()

    total_messages = 0
    total_clicks = 0
    for name, info in links.items():
        total_clicks += info.get("click_count", 0)

    for user in users:
        total_messages += user.get("message_count", 0)

    return {
        "total_users": len(users),
        "total_links": len(links) + len(link_map),
        "total_messages": total_messages,
        "total_clicks": total_clicks,
        "total_sent_messages": len(sent),
        "bot_username": BOT_USERNAME,
        "bot_token_set": bool(BOT_TOKEN),
    }


# ─────────────────────────────────────────────────────────
#  API — Bot Info
# ─────────────────────────────────────────────────────────

@app.get("/api/bot/info")
async def get_bot_info():
    try:
        result = await telegram_api.get_me()
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────────────────────
#  API — Bot Messages
# ─────────────────────────────────────────────────────────

@app.get("/api/bot-messages")
def get_bot_messages():
    messages = storage.load_bot_messages()
    return {"messages": list(messages.values())}


@app.put("/api/bot-messages/{key}")
def update_bot_message(key: str, req: UpdateBotMessageRequest):
    result = storage.save_bot_message(key, req.text)
    return result


@app.delete("/api/bot-messages/{key}")
def reset_bot_message(key: str):
    result = storage.reset_bot_message(key)
    return result


@app.post("/api/bot-messages")
def add_bot_message(req: AddBotMessageRequest):
    """Add a new custom bot message template."""
    result = storage.add_bot_message(
        key=req.key,
        title=req.title,
        description=req.description,
        text=req.text,
        variables=req.variables,
    )
    return result


# ─────────────────────────────────────────────────────────
#  API — Special Messages
# ─────────────────────────────────────────────────────────

@app.get("/api/special-message")
def get_special_messages():
    entries = storage.load_all_special_messages()
    return {"entries": entries}


@app.post("/api/special-messages")
def set_special_message_api(req: SetSpecialMessageRequest):
    storage.set_special_message(req.user_id, req.key, req.text)
    return {"ok": True}


@app.delete("/api/special-messages/{user_id}/{key}")
def delete_special_message_api(user_id: int, key: str):
    success = storage.delete_special_message(user_id, key)
    if not success:
        raise HTTPException(status_code=404, detail="Special message not found")
    return {"ok": True}


# ─────────────────────────────────────────────────────────
#  API — Settings
# ─────────────────────────────────────────────────────────

@app.get("/api/settings")
def get_settings():
    settings_file = os.path.join(os.path.dirname(__file__), "data", "settings.json")
    return storage._load_json(settings_file, {
        "bot_token": BOT_TOKEN,
        "bot_username": BOT_USERNAME,
    })


@app.post("/api/settings")
def save_settings(req: UpdateSettingsRequest):
    settings_file = os.path.join(os.path.dirname(__file__), "data", "settings.json")
    existing = storage._load_json(settings_file, {})
    if req.bot_token is not None:
        existing["bot_token"] = req.bot_token
    if req.bot_username is not None:
        existing["bot_username"] = req.bot_username
    storage._save_json(settings_file, existing)
    return {"ok": True}


# ─────────────────────────────────────────────────────────
#  API — Webhook
# ─────────────────────────────────────────────────────────

@app.post("/api/bot/webhook")
async def set_bot_webhook(req: SetWebhookRequest):
    try:
        result = await telegram_api.set_webhook(req.webhook_url)
        if result.get("ok"):
            return {"ok": True, "message": "Webhook set successfully"}
        raise HTTPException(
            status_code=400,
            detail=result.get("description", "Error setting webhook")
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/bot/webhook/delete")
async def delete_bot_webhook():
    try:
        result = await telegram_api.delete_webhook()
        if result.get("ok"):
            return {"ok": True, "message": "Webhook deleted, switching to polling"}
        raise HTTPException(
            status_code=400,
            detail=result.get("description", "Error deleting webhook")
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────────────────────
#  API — Media
# ─────────────────────────────────────────────────────────

@app.get("/api/media/{filename}")
def get_media_file(filename: str):
    """Serve a media file."""
    media_dir = os.path.join(os.path.dirname(__file__), "data", "media")
    path = os.path.join(media_dir, filename)
    if os.path.exists(path):
        return FileResponse(path)
    raise HTTPException(status_code=404, detail="File not found")


# ─────────────────────────────────────────────────────────
#  Run
# ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=HOST, port=PORT)
