"""
اجرای همزمان ربات تلگرام و API
"""
import asyncio
import subprocess
import sys
import os


def run_bot():
    """اجرای ربات تلگرام"""
    subprocess.run([sys.executable, "bot.py"])


def run_api():
    """اجرای FastAPI"""
    subprocess.run([
        sys.executable, "-m", "uvicorn",
        "api:app",
        "--host", "0.0.0.0",
        "--port", "8001",
        "--reload",
    ])


if __name__ == "__main__":
    import threading

    print("🚀 راه‌اندازی فضولگیر تلگرام...")
    print("📡 API: http://localhost:8000")
    print("📖 Docs: http://localhost:8000/docs")
    print()

    api_thread = threading.Thread(target=run_api, daemon=True)
    api_thread.start()

    # ربات در thread اصلی
    run_bot()
