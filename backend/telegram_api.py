"""
Telegram Bot API wrapper — handles all Telegram API calls.
"""
import logging
import os
import httpx
from config import BOT_TOKEN, PROFILE_PHOTOS_DIR, MEDIA_DIR, BOT_USERNAME

logger = logging.getLogger(__name__)

BASE_URL = "https://api.telegram.org/bot{token}"
FILE_URL = "https://api.telegram.org/file/bot{token}"


def _url(method: str) -> str:
    return f"{BASE_URL.format(token=BOT_TOKEN)}/{method}"


async def send_message(chat_id: int, text: str, parse_mode: str = "HTML",
                       reply_markup: dict = None, reply_to_message_id: int = None) -> dict:
    """Send a text message to a user."""
    if not BOT_TOKEN:
        logger.warning("[API] BOT_TOKEN not set, skipping send_message")
        return {}

    payload = {
        "chat_id": chat_id,
        "text": text,
        "parse_mode": parse_mode,
    }
    if reply_markup:
        payload["reply_markup"] = reply_markup
    if reply_to_message_id:
        payload["reply_to_message_id"] = reply_to_message_id

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(_url("sendMessage"), json=payload)
        data = resp.json()
        if not data.get("ok"):
            logger.error(f"[API] sendMessage failed: {data}")
        return data.get("result", {})


async def send_photo(chat_id: int, photo_path: str, caption: str = "",
                     parse_mode: str = "HTML", reply_to_message_id: int = None) -> dict:
    """Send a photo to a user."""
    if not BOT_TOKEN:
        logger.warning("[API] BOT_TOKEN not set, skipping send_photo")
        return {}

    payload = {
        "chat_id": chat_id,
        "caption": caption,
        "parse_mode": parse_mode,
    }
    if reply_to_message_id:
        payload["reply_to_message_id"] = reply_to_message_id

    async with httpx.AsyncClient(timeout=30) as client:
        with open(photo_path, "rb") as f:
            files = {"photo": (os.path.basename(photo_path), f, "image/jpeg")}
            resp = await client.post(_url("sendPhoto"), data=payload, files=files)
            data = resp.json()
            if not data.get("ok"):
                logger.error(f"[API] sendPhoto failed: {data}")
            return data.get("result", {})


async def send_document(chat_id: int, doc_path: str, caption: str = "",
                        parse_mode: str = "HTML", reply_to_message_id: int = None) -> dict:
    """Send a document to a user."""
    if not BOT_TOKEN:
        logger.warning("[API] BOT_TOKEN not set, skipping send_document")
        return {}

    payload = {
        "chat_id": chat_id,
        "caption": caption,
        "parse_mode": parse_mode,
    }
    if reply_to_message_id:
        payload["reply_to_message_id"] = reply_to_message_id

    async with httpx.AsyncClient(timeout=30) as client:
        with open(doc_path, "rb") as f:
            files = {"document": (os.path.basename(doc_path), f, "application/octet-stream")}
            resp = await client.post(_url("sendDocument"), data=payload, files=files)
            data = resp.json()
            if not data.get("ok"):
                logger.error(f"[API] sendDocument failed: {data}")
            return data.get("result", {})


async def delete_message(chat_id: int, message_id: int) -> dict:
    """Delete a message."""
    if not BOT_TOKEN:
        return {}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            _url("deleteMessage"),
            json={"chat_id": chat_id, "message_id": message_id},
        )
        return resp.json()


async def get_me() -> dict:
    """Get bot info."""
    if not BOT_TOKEN:
        return {}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(_url("getMe"))
        return resp.json()


async def set_webhook(url: str) -> dict:
    """Set webhook."""
    if not BOT_TOKEN:
        return {}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(_url("setWebhook"), json={"url": url})
        return resp.json()


async def delete_webhook() -> dict:
    """Delete webhook (for switching to polling)."""
    if not BOT_TOKEN:
        return {}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(_url("deleteWebhook"))
        return resp.json()


async def get_updates(offset: int = 0, timeout: int = 30) -> list:
    """Get updates via polling."""
    if not BOT_TOKEN:
        return []

    async with httpx.AsyncClient(timeout=timeout + 5) as client:
        resp = await client.get(
            _url("getUpdates"),
            params={"offset": offset, "timeout": timeout},
        )
        data = resp.json()
        if data.get("ok"):
            return data.get("result", [])
        return []


async def download_profile_photo(user_id: int) -> str:
    """Download and save a user's profile photo."""
    if not BOT_TOKEN:
        return ""

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(
                _url("getUserProfilePhotos"),
                params={"user_id": user_id, "limit": 1},
            )
            data = resp.json()
            if not data.get("ok"):
                return ""

            photos = data.get("result", {}).get("photos", [])
            if not photos:
                return ""

            photo = photos[0][-1]
            file_id = photo.get("file_id", "")
            if not file_id:
                return ""

            file_resp = await client.get(
                _url("getFile"),
                params={"file_id": file_id},
            )
            file_data = file_resp.json()
            if not file_data.get("ok"):
                return ""

            file_path = file_data.get("result", {}).get("file_path", "")
            if not file_path:
                return ""

            # Download the file
            file_url = f"{FILE_URL.format(token=BOT_TOKEN)}/{file_path}"
            dl_resp = await client.get(file_url)

            os.makedirs(PROFILE_PHOTOS_DIR, exist_ok=True)
            save_path = os.path.join(PROFILE_PHOTOS_DIR, f"{user_id}.jpg")
            with open(save_path, "wb") as f:
                f.write(dl_resp.content)

            return save_path

    except Exception as e:
        logger.debug(f"[API] Photo download error for {user_id}: {e}")
        return ""


async def download_file(file_id: str, filename: str) -> str:
    """Download a file (photo, document, etc.) by file_id."""
    if not BOT_TOKEN:
        return ""

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            # Get file path
            file_resp = await client.get(
                _url("getFile"),
                params={"file_id": file_id},
            )
            file_data = file_resp.json()
            if not file_data.get("ok"):
                return ""

            file_path = file_data.get("result", {}).get("file_path", "")
            if not file_path:
                return ""

            # Download the file
            file_url = f"{FILE_URL.format(token=BOT_TOKEN)}/{file_path}"
            dl_resp = await client.get(file_url)

            os.makedirs(MEDIA_DIR, exist_ok=True)
            save_path = os.path.join(MEDIA_DIR, filename)
            with open(save_path, "wb") as f:
                f.write(dl_resp.content),
            return save_path

    except Exception as e:
        logger.debug(f"[API] File download error for {file_id}: {e}")
        return ""


async def get_file_url(file_id: str) -> str:
    """Get the URL of a file."""
    if not BOT_TOKEN:
        return ""

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(
                _url("getFile"),
                params={"file_id": file_id},
            )
            data = resp.json()
            if data.get("ok"):
                file_path = data.get("result", {}).get("file_path", "")
                return f"{FILE_URL.format(token=BOT_TOKEN)}/{file_path}"
            return ""
    except Exception as e:
        logger.debug(f"[API] get_file_url error for {file_id}: {e}")
        return ""


async def edit_message_text(chat_id: int, message_id: int, text: str,
                            parse_mode: str = "HTML") -> dict:
    """Edit a message text."""
    if not BOT_TOKEN:
        return {}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            _url("editMessageText"),
            json={
                "chat_id": chat_id,
                "message_id": message_id,
                "text": text,
                "parse_mode": parse_mode,
            },
        )
        return resp.json()


async def ban_chat_member(chat_id: int, user_id: int) -> dict:
    """Ban a user from a chat/group."""
    if not BOT_TOKEN:
        return {}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            _url("banChatMember"),
            json={"chat_id": chat_id, "user_id": user_id},
        )
        return resp.json()


async def unban_chat_member(chat_id: int, user_id: int) -> dict:
    """Unban a user from a chat/group."""
    if not BOT_TOKEN:
        return {}

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            _url("unbanChatMember"),
            json={"chat_id": chat_id, "user_id": user_id},
        )
        return resp.json()


async def get_chat_member_count(chat_id: int) -> int:
    """Get the number of members in a chat."""
    if not BOT_TOKEN:
        return 0

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(
            _url("getChatMemberCount"),
            params={"chat_id": chat_id},
        )
        data = resp.json()
        if data.get("ok"):
            return data.get("result", 0)
        return 0
