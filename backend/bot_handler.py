"""
Bot message handler — processes all incoming Telegram updates.
"""
import asyncio
import logging
import os
from typing import Optional

import telegram_api
import storage
from config import BOT_USERNAME

logger = logging.getLogger(__name__)


async def _send_and_store(chat_id: int, text: str, source: str = "bot",
                          reply_to_message_id: int = None) -> dict:
    """Send a message via Telegram API and store it in sent_messages."""
    result = await telegram_api.send_message(
        chat_id, text, reply_to_message_id=reply_to_message_id
    )
    message_id = result.get("message_id", 0) if isinstance(result, dict) else 0
    storage.add_sent_message(chat_id, message_id, text, source=source)
    return result


async def handle_update(update: dict) -> None:
    """Process an incoming Telegram update."""
    # Handle regular messages
    message = update.get("message")
    if message:
        await handle_message(message)
        return

    # Handle edited messages
    edited_message = update.get("edited_message")
    if edited_message:
        await handle_edited_message(edited_message)
        return


async def handle_message(message: dict) -> None:
    """Process an incoming message."""
    from_user = message.get("from")
    if not from_user:
        return

    user_id = from_user["id"]
    text = message.get("text", "") or message.get("caption", "")

    # Always upsert the user
    storage.upsert_user(from_user)

    # Download profile photo in background
    asyncio.create_task(_download_and_save_photo(user_id))

    if text.startswith("/start"):
        await handle_start(message, from_user, text)
    elif text.strip() == "/getlink":
        await handle_getlink(message, from_user)
    elif text.strip() == "/help":
        await handle_help(message, from_user)
    elif text.strip() == "/mylinks":
        await handle_mylinks(message, from_user)
    else:
        await handle_regular_message(message, from_user)


async def handle_edited_message(message: dict) -> None:
    """Process an edited message."""
    from_user = message.get("from")
    if not from_user:
        return

    user_id = from_user["id"]
    new_text = message.get("text", "") or message.get("caption", "")

    # Update the message in storage
    storage.update_message(user_id, message.get("message_id"), new_text)
    storage.update_sent_message_by_telegram_id(user_id, message.get("message_id"), new_text)

    logger.info(f"[BOT] edited_message | user={user_id} | msg_id={message.get('message_id')}")


async def handle_start(message: dict, from_user: dict, text: str) -> None:
    """
    Process the /start command.
    If it has a deep-link parameter, someone clicked a private link.
    """
    user_id = from_user["id"]
    first_name = from_user.get("first_name", "")
    username = from_user.get("username", "")

    # Extract the deep-link payload after /start
    parts = text.strip().split(maxsplit=1)
    source_token = parts[1].strip() if len(parts) > 1 else ""

    # Check if this token belongs to another user's private link
    owner_user_id = None
    if source_token:
        owner_user_id = storage.get_user_id_by_token(source_token)

    # Record the source link
    source_link = source_token
    user_record = storage.upsert_user(from_user, source_link=source_link)

    # Record click on public links (non-private)
    if source_link and owner_user_id is None:
        storage.record_link_click(source_link, user_id)

    # ─── Handle private link clicks ───
    if source_token and owner_user_id is not None:
        # User clicked someone else's private link
        owner = storage.load_user(owner_user_id)
        owner_name = owner.get("first_name", "Link Owner") if owner else "Link Owner"
        owner_username = owner.get("username", "") if owner else ""

        target_first_name = owner_name

        # Check for custom special message
        custom = storage.get_special_message(
            owner_user_id, owner_username, "welcome_with_link",
            first_name=target_first_name, owner_name=owner_name, source_link=source_token
        )
        if custom:
            welcome_text = custom
        else:
            welcome_text = storage.get_bot_message(
                "welcome_with_link",
                first_name=target_first_name,
                source_link=source_token,
                owner_name=owner_name
            )

        await _send_and_store(user_id, welcome_text)

        # Notify the link owner (if they are not the visitor)
        if owner_user_id != user_id:
            visitor_name = first_name
            visitor_username = f"@{username}" if username else "(no username)"

            notify_custom = storage.get_special_message(
                owner_user_id, owner_username, "notify_owner",
                visitor_name=visitor_name, visitor_username=visitor_username
            )
            notify_text = notify_custom or storage.get_bot_message(
                "notify_owner",
                visitor_name=visitor_name,
                visitor_username=visitor_username
            )
            await _send_and_store(owner_user_id, notify_text)

    elif source_link:
        # Public link (name-based, no owner)
        welcome_text = storage.get_bot_message(
            "welcome_with_link",
            first_name=first_name,
            source_link=source_link,
            owner_name=source_link
        )
        await _send_and_store(user_id, welcome_text)
    else:
        # Direct /start (no deep link)
        welcome_text = storage.get_bot_message(
            "welcome_direct",
            first_name=first_name
        )
        await _send_and_store(user_id, welcome_text)

    # Save the message
    storage.save_message(user_id, message)

    logger.info(f"[BOT] /start | user={user_id} | token={source_token or '(direct)'}")


async def handle_getlink(message: dict, from_user: dict) -> None:
    """
    /getlink command — create a private link for the user.
    """
    user_id = from_user["id"]
    first_name = from_user.get("first_name", "")

    storage.upsert_user(from_user)
    asyncio.create_task(_download_and_save_photo(user_id))

    # Get or create user's private token
    token = storage.get_or_create_user_token(user_id, first_name)

    # Build deep link
    if BOT_USERNAME:
        deep_link = f"https://t.me/{BOT_USERNAME}?start={token}"
    else:
        deep_link = f"t.me/BOT_USERNAME?start={token}"

    # Check for custom message
    custom = storage.get_special_message(
        user_id, from_user.get("username", ""), "getlink_response",
        first_name=first_name, link=deep_link
    )
    response_text = custom or storage.get_bot_message(
        "getlink_response",
        first_name=first_name,
        link=deep_link
    )

    await _send_and_store(user_id, response_text)

    storage.save_message(user_id, message)

    logger.info(f"[BOT] /getlink | user={user_id} | token={token}")


async def handle_help(message: dict, from_user: dict) -> None:
    """
    /help command — show bot usage info.
    """
    user_id = from_user["id"]

    help_text = storage.get_bot_message("help")
    await _send_and_store(user_id, help_text)

    storage.save_message(user_id, message)

    logger.info(f"[BOT] /help | user={user_id}")


async def handle_mylinks(message: dict, from_user: dict) -> None:
    """
    /mylinks command — show user's private link.
    """
    user_id = from_user["id"]
    first_name = from_user.get("first_name", "")

    token = storage.get_or_create_user_token(user_id, first_name)

    if BOT_USERNAME:
        deep_link = f"https://t.me/{BOT_USERNAME}?start={token}"
    else:
        deep_link = f"t.me/BOT_USERNAME?start={token}"

    text = f"🔗 Your private link:\n\n<code>{deep_link}</code>\n\nShare this link to let others visit your profile."
    await _send_and_store(user_id, text)

    storage.save_message(user_id, message)

    logger.info(f"[BOT] /mylinks | user={user_id}")


async def handle_regular_message(message: dict, from_user: dict) -> None:
    """Process regular (non-command) messages."""
    user_id = from_user["id"]

    # Check if this message has media
    has_media = False
    media_info = {}

    if message.get("photo"):
        has_media = True
        photo = message["photo"][-1]  # Highest resolution
        media_info = {
            "type": "photo",
            "file_id": photo.get("file_id", ""),
            "file_size": photo.get("file_size", 0),
        }
    elif message.get("document"):
        has_media = True
        doc = message["document"]
        media_info = {
            "type": "document",
            "file_id": doc.get("file_id", ""),
            "file_name": doc.get("file_name", ""),
            "file_size": doc.get("file_size", 0),
        }
    elif message.get("video"):
        has_media = True
        video = message["video"]
        media_info = {
            "type": "video",
            "file_id": video.get("file_id", ""),
            "file_size": video.get("file_size", 0),
        }
    elif message.get("audio"):
        has_media = True
        audio = message["audio"]
        media_info = {
            "type": "audio",
            "file_id": audio.get("file_id", ""),
            "file_name": audio.get("file_name", ""),
            "file_size": audio.get("file_size", 0),
        }
    elif message.get("voice"):
        has_media = True
        voice = message["voice"]
        media_info = {
            "type": "voice",
            "file_id": voice.get("file_id", ""),
            "file_size": voice.get("file_size", 0),
        }
    elif message.get("sticker"):
        has_media = True
        sticker = message["sticker"]
        media_info = {
            "type": "sticker",
            "file_id": sticker.get("file_id", ""),
        }
    elif message.get("animation"):
        has_media = True
        anim = message["animation"]
        media_info = {
            "type": "animation",
            "file_id": anim.get("file_id", ""),
        }

    # Save message with media info
    storage.save_message(user_id, message, media_info=media_info if has_media else None)

    # If it's a media message, try to download it in the background
    if has_media and media_info.get("file_id"):
        asyncio.create_task(
            _download_media(user_id, message.get("message_id"), media_info)
        )

    # Send acknowledgment
    custom = storage.get_special_message(
        user_id, from_user.get("username", ""), "message_received"
    )
    response_text = custom or storage.get_bot_message("message_received")
    await _send_and_store(user_id, response_text)

    logger.info(f"[BOT] message | user={user_id} | media={has_media}")


async def handle_regular_message_with_media(message: dict, from_user: dict) -> None:
    """Process regular messages that contain media."""
    user_id = from_user["id"]
    storage.save_message(user_id, message)

    # Download media in background
    if message.get("photo"):
        photo = message["photo"][-1]
        asyncio.create_task(_download_file(photo.get("file_id"), f"photo_{user_id}_{message.get('message_id')}.jpg"))
    elif message.get("document"):
        doc = message["document"]
        asyncio.create_task(_download_file(doc.get("file_id"), doc.get("file_name", f"doc_{user_id}_{message.get('message_id')}")))
    elif message.get("video"):
        video = message["video"]
        asyncio.create_task(_download_file(video.get("file_id"), f"video_{user_id}_{message.get('message_id')}.mp4"))

    # Send acknowledgment
    custom = storage.get_special_message(
        user_id, from_user.get("username", ""), "message_received"
    )
    response_text = custom or storage.get_bot_message("message_received")
    await _send_and_store(user_id, response_text)

    logger.info(f"[BOT] media_message | user={user_id}")


async def _download_and_save_photo(user_id: int) -> None:
    """Download and save user's profile photo."""
    try:
        photo_path = await telegram_api.download_profile_photo(user_id)
        if photo_path:
            storage.update_user_photo(user_id, photo_path)
    except Exception as e:
        logger.debug(f"[BOT] Photo download failed for {user_id}: {e}")


async def _download_media(user_id: int, message_id: int, media_info: dict) -> None:
    """Download media file from Telegram."""
    try:
        file_id = media_info.get("file_id", "")
        if not file_id:
            return

        filename = media_info.get("file_name", f"{media_info.get('type', 'file')}_{user_id}_{message_id}")
        save_path = await telegram_api.download_file(file_id, filename)
        if save_path:
            storage.update_message_media_path(user_id, message_id, save_path)
    except Exception as e:
        logger.debug(f"[BOT] Media download failed for user={user_id}, msg={message_id}: {e}")


async def _download_file(file_id: str, filename: str) -> None:
    """Download a file from Telegram."""
    try:
        await telegram_api.download_file(file_id, filename)
    except Exception as e:
        logger.debug(f"[BOT] File download failed for {file_id}: {e}")
