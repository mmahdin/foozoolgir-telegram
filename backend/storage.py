"""
Storage module — handles all JSON-based data persistence.
"""
import json
import os
import uuid
from datetime import datetime
from typing import Optional

from config import (
    USERS_DIR, MESSAGES_DIR, LINKS_FILE, PROFILE_PHOTOS_DIR,
    LINK_MAP_FILE, SENT_MESSAGES_FILE, SPECIAL_MESSAGES_FILE,
    BOT_MESSAGES_FILE, BLOCKED_LINKS_FILE, MEDIA_DIR
)


# ─────────────────────────────────────────────────────────
#  Helper
# ─────────────────────────────────────────────────────────

def _now() -> str:
    return datetime.utcnow().isoformat()


def _load_json(path: str, default):
    if not os.path.exists(path) or os.path.getsize(path) == 0:
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def _save_json(path: str, data):
    os.makedirs(os.path.dirname(path), exist_ok=True) if os.path.dirname(path) else None
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


# ─────────────────────────────────────────────────────────
#  Link Map  (token → user_id)
# ─────────────────────────────────────────────────────────

def load_link_map() -> dict:
    return _load_json(LINK_MAP_FILE, {})


def save_link_map(data: dict):
    _save_json(LINK_MAP_FILE, data)


def get_or_create_user_token(user_id: int, first_name: str = "") -> str:
    link_map = load_link_map()
    str_id = str(user_id)
    for token, uid in link_map.items():
        if uid == str_id:
            return token
    token = str(uuid.uuid4()).replace("-", "")[:20]
    link_map[token] = str_id
    save_link_map(link_map)
    return token


def get_user_id_by_token(token: str) -> Optional[int]:
    link_map = load_link_map()
    val = link_map.get(token)
    if val is not None:
        return int(val)
    return None


def revoke_user_token(user_id: int) -> bool:
    """Revoke a user's token (make their link invalid)."""
    link_map = load_link_map()
    str_id = str(user_id)
    for token, uid in list(link_map.items()):
        if uid == str_id:
            del link_map[token]
            save_link_map(link_map)
            return True
    return False


# ─────────────────────────────────────────────────────────
#  Links  (name-based public links)
# ─────────────────────────────────────────────────────────

def load_links() -> dict:
    return _load_json(LINKS_FILE, {})


def save_links(data: dict):
    _save_json(LINKS_FILE, data)


def create_link(name: str, label: str = "") -> dict:
    links = load_links()
    if name in links:
        return {"error": f"Link '{name}' already exists"}
    links[name] = {
        "name": name,
        "label": label or name,
        "created_at": _now(),
        "click_count": 0,
        "visitors": [],
        "blocked": False,
    }
    save_links(links)
    return links[name]


def delete_link(name: str) -> bool:
    links = load_links()
    if name not in links:
        return False
    del links[name]
    save_links(links)
    return True


def block_link(name: str) -> bool:
    """Block a link (prevent future clicks)."""
    links = load_links()
    if name not in links:
        return False
    links[name]["blocked"] = True
    save_links(links)
    return True


def unblock_link(name: str) -> bool:
    """Unblock a link (allow clicks again)."""
    links = load_links()
    if name not in links:
        return False
    links[name]["blocked"] = False
    save_links(links)
    return True


def record_link_click(link_name: str, user_id: int):
    links = load_links()
    if link_name not in links:
        return
    if links[link_name].get("blocked", False):
        return  # Don't record clicks on blocked links
    links[link_name]["click_count"] = links[link_name].get("click_count", 0) + 1
    visitors = links[link_name].get("visitors", [])
    if user_id not in visitors:
        visitors.append(user_id)
    links[link_name]["visitors"] = visitors
    save_links(links)


def get_blocked_links() -> list:
    links = load_links()
    return [name for name, info in links.items() if info.get("blocked", False)]


# ─────────────────────────────────────────────────────────
#  Users
# ─────────────────────────────────────────────────────────

def _user_path(user_id: int) -> str:
    return os.path.join(USERS_DIR, f"{user_id}.json")


def load_user(user_id: int) -> Optional[dict]:
    return _load_json(_user_path(user_id), None)


def upsert_user(from_user: dict, source_link: str = "") -> dict:
    user_id = from_user["id"]
    existing = load_user(user_id) or {}

    first_name = from_user.get("first_name", "")
    last_name = from_user.get("last_name", "")
    username = from_user.get("username", "")

    source_links = existing.get("source_links", [])
    if source_link and source_link not in source_links:
        source_links.append(source_link)

    record = {
        "id": user_id,
        "first_name": first_name,
        "last_name": last_name,
        "username": username,
        "is_bot": from_user.get("is_bot", False),
        "language_code": from_user.get("language_code", ""),
        "first_seen": existing.get("first_seen", _now()),
        "last_seen": _now(),
        "profile_photo_path": existing.get("profile_photo_path", ""),
        "source_links": source_links,
        "message_count": existing.get("message_count", 0),
        "is_blocked": existing.get("is_blocked", False),
        "is_premium": from_user.get("is_premium", False),
    }
    os.makedirs(USERS_DIR, exist_ok=True)
    _save_json(_user_path(user_id), record)
    return record


def update_user_photo(user_id: int, photo_path: str):
    user = load_user(user_id)
    if user:
        user["profile_photo_path"] = photo_path
        _save_json(_user_path(user_id), user)


def block_user(user_id: int) -> bool:
    """Block a user (prevent them from using the bot)."""
    user = load_user(user_id)
    if user:
        user["is_blocked"] = True
        _save_json(_user_path(user_id), user)
        return True
    return False


def unblock_user(user_id: int) -> bool:
    """Unblock a user."""
    user = load_user(user_id)
    if user:
        user["is_blocked"] = False
        _save_json(_user_path(user_id), user)
        return True
    return False


def load_all_users() -> list:
    users = []
    if not os.path.exists(USERS_DIR):
        return users
    for fname in os.listdir(USERS_DIR):
        if fname.endswith(".json"):
            path = os.path.join(USERS_DIR, fname)
            data = _load_json(path, None)
            if data:
                users.append(data)
    users.sort(key=lambda u: u.get("last_seen", ""), reverse=True)
    return users


def delete_user(user_id: int) -> bool:
    """Delete a user's record."""
    path = _user_path(user_id)
    if os.path.exists(path):
        os.remove(path)
        # Also delete their messages
        msg_path = os.path.join(MESSAGES_DIR, f"{user_id}.json")
        if os.path.exists(msg_path):
            os.remove(msg_path)
        return True
    return False


# ─────────────────────────────────────────────────────────
#  Messages
# ─────────────────────────────────────────────────────────

def _msg_path(user_id: int) -> str:
    return os.path.join(MESSAGES_DIR, f"{user_id}.json")


def save_message(user_id: int, message: dict, media_info: dict = None):
    os.makedirs(MESSAGES_DIR, exist_ok=True)
    messages = _load_json(_msg_path(user_id), [])

    msg_type = "text"
    if message.get("photo"):
        msg_type = "photo"
    elif message.get("document"):
        msg_type = "document"
    elif message.get("video"):
        msg_type = "video"
    elif message.get("audio"):
        msg_type = "audio"
    elif message.get("voice"):
        msg_type = "voice"
    elif message.get("sticker"):
        msg_type = "sticker"
    elif message.get("animation"):
        msg_type = "animation"

    entry = {
        "message_id": message.get("message_id", 0),
        "text": message.get("text", "") or message.get("caption", ""),
        "date": _now(),
        "type": msg_type,
        "media_info": media_info,
    }
    messages.append(entry)
    _save_json(_msg_path(user_id), messages)

    user = load_user(user_id)
    if user:
        user["message_count"] = user.get("message_count", 0) + 1
        _save_json(_user_path(user_id), user)


def update_message(user_id: int, message_id: int, new_text: str):
    """Update an existing message's text (for edited messages)."""
    messages = _load_json(_msg_path(user_id), [])
    for msg in messages:
        if msg.get("message_id") == message_id:
            msg["text"] = new_text
            msg["edited"] = True
            msg["edited_at"] = _now()
            break
    _save_json(_msg_path(user_id), messages)


def update_message_media_path(user_id: int, message_id: int, media_path: str):
    """Update a message's media file path after download."""
    messages = _load_json(_msg_path(user_id), [])
    for msg in messages:
        if msg.get("message_id") == message_id:
            if msg.get("media_info"):
                msg["media_info"]["local_path"] = media_path
            else:
                msg["media_info"] = {"local_path": media_path}
            break
    _save_json(_msg_path(user_id), messages)


def load_messages(user_id: int) -> list:
    return _load_json(_msg_path(user_id), [])


def delete_user_message(user_id: int, message_id: int) -> bool:
    """Delete a user's message from storage."""
    messages = _load_json(_msg_path(user_id), [])
    original_len = len(messages)
    messages = [m for m in messages if m.get("message_id") != message_id]
    if len(messages) < original_len:
        _save_json(_msg_path(user_id), messages)
        user = load_user(user_id)
        if user:
            user["message_count"] = max(0, user.get("message_count", 0) - 1)
            _save_json(_user_path(user_id), user)
        return True
    return False


# ─────────────────────────────────────────────────────────
#  Sent Messages (panel-sent + bot-sent)
# ─────────────────────────────────────────────────────────

def load_sent_messages() -> dict:
    return _load_json(SENT_MESSAGES_FILE, {})


def save_sent_messages(data: dict):
    _save_json(SENT_MESSAGES_FILE, data)


def add_sent_message(user_id: int, message_id: int, text: str, source: str = "panel") -> dict:
    """Save a sent message to storage."""
    sent = load_sent_messages()
    entry_id = str(uuid.uuid4())
    entry = {
        "id": entry_id,
        "user_id": user_id,
        "message_id": message_id,
        "text": text,
        "sent_at": _now(),
        "deleted": False,
        "source": source,  # "panel" or "bot"
    }
    sent[entry_id] = entry
    save_sent_messages(sent)
    return entry


def mark_sent_message_deleted(entry_id: str) -> bool:
    sent = load_sent_messages()
    if entry_id not in sent:
        return False
    sent[entry_id]["deleted"] = True
    save_sent_messages(sent)
    return True


def update_sent_message_by_telegram_id(user_id: int, telegram_message_id: int, new_text: str) -> bool:
    """Update a sent message by its Telegram message_id."""
    sent = load_sent_messages()
    for entry_id, entry in sent.items():
        if entry.get("user_id") == user_id and entry.get("message_id") == telegram_message_id:
            entry["text"] = new_text
            entry["edited"] = True
            entry["edited_at"] = _now()
            save_sent_messages(sent)
            return True
    return False


def get_user_sent_messages(user_id: int) -> list:
    sent = load_sent_messages()
    result = [v for v in sent.values() if v.get("user_id") == user_id]
    result.sort(key=lambda m: m.get("sent_at", ""))
    return result


def delete_sent_message_by_id(entry_id: str) -> bool:
    """Delete a sent message entry from storage."""
    sent = load_sent_messages()
    if entry_id in sent:
        del sent[entry_id]
        save_sent_messages(sent)
        return True
    return False


# ─────────────────────────────────────────────────────────
#  Bot Messages (default message templates)
# ─────────────────────────────────────────────────────────

DEFAULT_BOT_MESSAGES = {
    "welcome_with_link": {
        "key": "welcome_with_link",
        "title": "Welcome (via link click)",
        "description": "Sent when a user clicks on someone's private link",
        "variables": ["first_name", "owner_name", "source_link"],
        "text": "👋 Hi {first_name}! I'll let {owner_name} know you visited their profile 👀",
    },
    "welcome_direct": {
        "key": "welcome_direct",
        "title": "Welcome (direct start)",
        "description": "Sent when a user starts the bot directly with /start",
        "variables": ["first_name"],
        "text": "👋 Hi {first_name}! Welcome to the bot.",
    },
    "message_received": {
        "key": "message_received",
        "title": "Message received",
        "description": "Sent when a user sends a regular message",
        "variables": [],
        "text": "✅ Your message has been received!",
    },
    "notify_owner": {
        "key": "notify_owner",
        "title": "Notify link owner",
        "description": "Sent to the link owner when someone clicks their link",
        "variables": ["visitor_name", "visitor_username"],
        "text": "🔔 {visitor_name} ({visitor_username}) visited your profile!",
    },
    "getlink_response": {
        "key": "getlink_response",
        "title": "Response to /getlink",
        "description": "Sent when a user requests their private link",
        "variables": ["first_name", "link"],
        "text": "🔗 Hi {first_name}! Here's your private link:\n\n{link}\n\nShare this link with anyone you want to know when they visit your profile 👀",
    },
    "help": {
        "key": "help",
        "title": "Help message",
        "description": "Sent when a user requests help with /help",
        "variables": [],
        "text": "🤖 <b>Bot Commands:</b>\n\n/start - Start the bot\n/getlink - Get your private link\n/mylinks - View your links\n/help - Show this help message\n\n<b>How it works:</b>\n1. Use /getlink to get your private link\n2. Share the link with anyone\n3. When they click it, you'll be notified!",
    },
}


def load_bot_messages() -> dict:
    saved = _load_json(BOT_MESSAGES_FILE, {})
    # Merge with defaults (saved takes priority)
    merged = {**DEFAULT_BOT_MESSAGES}
    for key, val in saved.items():
        if key in merged:
            merged[key]["text"] = val.get("text", merged[key]["text"])
    return merged


def save_bot_message(key: str, text: str) -> dict:
    saved = _load_json(BOT_MESSAGES_FILE, {})
    saved[key] = {"text": text}
    _save_json(BOT_MESSAGES_FILE, saved)
    messages = load_bot_messages()
    return messages.get(key, {})


def reset_bot_message(key: str) -> dict:
    saved = _load_json(BOT_MESSAGES_FILE, {})
    if key in saved:
        del saved[key]
        _save_json(BOT_MESSAGES_FILE, saved)
    messages = load_bot_messages()
    return messages.get(key, {})


def get_bot_message(key: str, **kwargs) -> str:
    messages = load_bot_messages()
    msg = messages.get(key, {})
    text = msg.get("text", "")
    for k, v in kwargs.items():
        text = text.replace("{" + k + "}", str(v))
    return text


def add_bot_message(key: str, title: str, description: str, text: str,
                    variables: list = None) -> dict:
    """Add a custom bot message template."""
    saved = _load_json(BOT_MESSAGES_FILE, {})
    saved[key] = {
        "key": key,
        "title": title,
        "description": description,
        "text": text,
        "variables": variables or [],
    }
    _save_json(BOT_MESSAGES_FILE, saved)
    return saved[key]


# ─────────────────────────────────────────────────────────
#  Special Messages (per-user custom messages)
# ─────────────────────────────────────────────────────────

def load_special_messages() -> dict:
    return _load_json(SPECIAL_MESSAGES_FILE, {})


def save_special_messages(data: dict):
    _save_json(SPECIAL_MESSAGES_FILE, data)


def get_special_message(user_id: int, username: str, key: str, **kwargs) -> Optional[str]:
    special = load_special_messages()
    user_key = str(user_id)
    if user_key in special and key in special[user_key]:
        text = special[user_key][key]
        for k, v in kwargs.items():
            text = text.replace("{" + k + "}", str(v))
        return text
    return None


def set_special_message(user_id: int, key: str, text: str):
    special = load_special_messages()
    user_key = str(user_id)
    if user_key not in special:
        special[user_key] = {}
    special[user_key][key] = text
    save_special_messages(special)


def delete_special_message(user_id: int, key: str) -> bool:
    special = load_special_messages()
    user_key = str(user_id)
    if user_key in special and key in special[user_key]:
        del special[user_key][key]
        if not special[user_key]:
            del special[user_key]
        save_special_messages(special)
        return True
    return False


def load_all_special_messages() -> list:
    special = load_special_messages()
    entries = []
    for user_id_str, messages in special.items():
        user = load_user(int(user_id_str))
        entries.append({
            "user_id": int(user_id_str),
            "user": user,
            "messages": messages,
        })
    return entries


# ─────────────────────────────────────────────────────────
#  Blocked Links
# ─────────────────────────────────────────────────────────

def load_blocked_links() -> dict:
    return _load_json(BLOCKED_LINKS_FILE, {})


def save_blocked_links(data: dict):
    _save_json(BLOCKED_LINKS_FILE, data)


def block_link_entry(link_name: str, reason: str = "") -> dict:
    blocked = load_blocked_links()
    if link_name in blocked:
        return {"error": f"Link '{link_name}' is already blocked"}
    blocked[link_name] = {
        "name": link_name,
        "reason": reason,
        "blocked_at": _now(),
    }
    save_blocked_links(blocked)
    return blocked[link_name]


def unblock_link_entry(link_name: str) -> bool:
    blocked = load_blocked_links()
    if link_name in blocked:
        del blocked[link_name]
        save_blocked_links(blocked)
        return True
    return False


def is_link_blocked(link_name: str) -> bool:
    blocked = load_blocked_links()
    return link_name in blocked
