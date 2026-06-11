# Telegram Spy Bot 🕵️‍♂️

A full-featured Telegram bot management panel built with **FastAPI** (backend) and **React + Vite** (frontend).  
This bot lets you create private tracking links, manage users, chat with them, and customize all bot messages.

---

## ✨ Features

- **Private Links**: Each user gets a unique tracking link. When someone clicks it, both the visitor and the link owner are notified.
- **Public Links**: Create named links from the panel for general tracking purposes.
- **Block/Unblock Links**: Prevent spam or malicious links from working.
- **Full Chat Interface**: Telegram-style chat with each user, showing both received and sent messages.
- **Send Messages**: Send text messages to any user directly from the panel.
- **Message Types**: The bot handles text, photos, documents, videos, audio, voice, stickers, and animations.
- **Customizable Bot Messages**: Edit all default bot response texts from the panel.
- **Per-User Special Messages**: Override default messages for specific users.
- **User Management**: View, block, unblock, and delete users.
- **Dashboard**: Real-time statistics about users, links, messages, and clicks.
- **Webhook or Polling**: Choose your preferred update delivery method.
- **JSON Storage**: All data is stored in simple JSON files (no database needed).

---

## 📁 Project Structure

```
├── backend/                  # Python FastAPI backend
│   ├── main.py               # Main application entry point
│   ├── telegram_api.py       # Telegram Bot API wrapper
│   ├── bot_handler.py        # Message/command processing
│   ├── storage.py            # JSON data persistence
│   ├── polling.py            # Long-polling for updates
│   ├── config.py             # Environment configuration
│   ├── requirements.txt      # Python dependencies
│   ├── .env.example          # Environment template
│   └── data/                 # JSON data storage (auto-created)
│       ├── users/            # Individual user records
│       ├── messages/         # User message histories
│       ├── profile_photos/   # Downloaded profile photos
│       └── media/            # Downloaded media files
│
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── App.tsx           # Main app component
│   │   ├── api.ts            # API client functions
│   │   ├── main.tsx          # React entry point
│   │   ├── index.css         # Global styles
│   │   └── pages/            # Page components
│   │       ├── DashboardPage.tsx
│   │       ├── LinksPage.tsx
│   │       ├── UsersPage.tsx
│   │       ├── MessagesPage.tsx
│   │       ├── BotMessagesPage.tsx
│   │       ├── SpecialMessagesPage.tsx
│   │       ├── BlockedLinksPage.tsx
│   │       └── SettingsPage.tsx
│   ├── package.json
│   ├── vite.config.ts
│   └── index.html
│
└── README.md                 # This file
```

---

## 🚀 Getting Started

### Step 1: Create a Telegram Bot

1. Open Telegram and search for **@BotFather**
2. Send `/newbot` to BotFather
3. Follow the instructions:
   - Choose a **name** for your bot (e.g., "My Spy Bot")
   - Choose a **username** for your bot (must end in `bot`, e.g., `my_spy_bot`)
4. BotFather will give you a **token** that looks like: `123456789:ABCdefGHIjklMNOpqrSTUvwxYZ`
5. **Copy this token** — you'll need it for configuration

### Step 2: Configure the Backend

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```

2. Copy the environment template:
   ```bash
   cp .env.example .env
   ```

3. Edit `.env` with your favorite editor:
   ```env
   # Telegram Bot Token (from BotFather)
   BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrSTUvwxYZ
   
   # Bot Username (without @)
   BOT_USERNAME=my_spy_bot
   
   # Server Configuration
   HOST=0.0.0.0
   PORT=8000
   FRONTEND_URL=http://localhost:3000
   ```

4. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Start the backend server:
   ```bash
   python main.py
   ```
   
   The API will be available at `http://localhost:8000`

### Step 3: Configure and Start the Frontend

1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```

2. Install Node.js dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and go to `http://localhost:3000`

---

## 📖 How It Works

### Private Links Flow

1. A user sends `/getlink` to the bot
2. The bot generates a unique token and creates a deep link: `https://t.me/YourBot?start=abc123def456`
3. The user shares this link with others
4. When someone clicks the link:
   - The bot starts for the visitor with the token as a parameter
   - The visitor receives: "Hi! I'll let [Owner] know you visited their profile 👀"
   - The owner receives: "🔔 [Visitor] visited your profile!"
5. All interactions are logged and visible in the panel chat

### Public Links Flow

1. Create a named link from the "Links" page (e.g., `promo_link`)
2. The link URL is: `https://t.me/YourBot?start=promo_link`
3. When someone clicks it:
   - The bot starts and records the click
   - The visitor receives a welcome message
4. You can view visitor statistics and block spam links

### Chat Interface

- Click on any user in the "Users" page to open a Telegram-style chat
- Messages are displayed chronologically with:
  - **Blue bubbles** for panel-sent messages (you)
  - **Purple bubbles** for bot auto-responses
  - **White bubbles** for user-received messages
- Each message shows the timestamp and status
- You can delete sent messages with a hover button
- Media messages (photos, documents, etc.) are displayed with type indicators

---

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| GET | `/api/users/{id}` | Get user details |
| GET | `/api/users/{id}/messages` | Get user's messages |
| GET | `/api/users/{id}/sent-messages` | Get sent messages to user |
| POST | `/api/users/{id}/send-message` | Send text message to user |
| DELETE | `/api/users/{id}/block` | Block a user |
| DELETE | `/api/users/{id}/unblock` | Unblock a user |
| DELETE | `/api/users/{id}` | Delete a user |
| GET | `/api/links` | List all links |
| POST | `/api/links` | Create a new link |
| DELETE | `/api/links/{name}` | Delete a link |
| POST | `/api/links/block` | Block a link |
| POST | `/api/links/unblock` | Unblock a link |
| GET | `/api/links/blocked` | List blocked links |
| GET | `/api/links/{name}/visitors` | Get link visitors |
| GET | `/api/bot-messages` | Get all bot message templates |
| PUT | `/api/bot-messages/{key}` | Update a bot message |
| DELETE | `/api/bot-messages/{key}` | Reset a bot message |
| POST | `/api/bot-messages` | Add a new message template |
| GET | `/api/special-message` | Get all special messages |
| POST | `/api/special-messages` | Set a special message for a user |
| DELETE | `/api/special-messages/{user_id}/{key}` | Delete a special message |
| GET | `/api/stats` | Get dashboard statistics |
| GET | `/api/bot/info` | Get bot information |
| GET | `/api/settings` | Get current settings |
| POST | `/api/settings` | Update settings |
| POST | `/api/bot/webhook` | Set webhook URL |
| POST | `/api/bot/webhook/delete` | Delete webhook (use polling) |
| POST | `/webhook` | Telegram webhook endpoint |

---

## 📦 Data Storage

All data is stored in JSON files under `backend/data/`:

- `users/` — Individual user profile files (`{user_id}.json`)
- `messages/` — Message history per user (`{user_id}.json`)
- `profile_photos/` — Downloaded profile photos (`{user_id}.jpg`)
- `media/` — Downloaded media files from messages
- `links.json` — Public link definitions and click tracking
- `link_map.json` — Private link token → user ID mapping
- `sent_messages.json` — All sent messages (panel + bot)
- `bot_messages.json` — Customized bot message templates
- `special_messages.json` — Per-user message overrides
- `blocked_links.json` — Blocked link records
- `settings.json` — Runtime settings (token, username)

---

## 🛠️ Development

### Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Building for Production

```bash
cd frontend
npm run build
```

---

## 📝 Bot Commands

| Command | Description |
|---------|-------------|
| `/start` | Start the bot (supports deep links) |
| `/getlink` | Get your private tracking link |
| `/mylinks` | View your private link |
| `/help` | Show help message |

---

## ⚠️ Notes

- **Never commit your `.env` file** — it contains your bot token
- For production deployment, use a process manager like **systemd** or **supervisor** for the backend
- Use **nginx** or **caddy** as a reverse proxy for HTTPS webhook support
- The JSON storage is suitable for small to medium bots. For large-scale deployments, consider migrating to a proper database
- Bot messages support HTML formatting — use `<b>`, `<i>`, `<code>`, `<a>` tags in your templates
- Variables in message templates: `{first_name}`, `{owner_name}`, `{visitor_name}`, `{visitor_username}`, `{link}`, `{source_link}`

---

## 📄 License

MIT
