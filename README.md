# 🕵️ فضولگیر تلگرام

<div dir="rtl">

ربات تلگرامی برای ردیابی بازدیدکنندگان پروفایل — با پنل مدیریت کامل

---

## ✨ ویژگی‌ها

### ربات تلگرام
- 🔗 **لینک اختصاصی** — هر کاربر لینک یونیک خودش رو داره
- 👀 **ردیابی بازدید** — هر بار کسی روی لینک کلیک کنه، هر دو طرف مطلع می‌شن
- 📊 **آمار** — تعداد کلیک و بازدید لینک‌ها
- 🔒 **مسدودسازی خودکار** — جلوگیری از سوءاستفاده
- 📋 **مدیریت لینک** — فعال/غیرفعال/حذف لینک‌ها
- 📢 **ارسال همگانی** — broadcast به تمام کاربران (فقط ادمین)

### پنل مدیریت (React)
- 📊 **داشبورد** — آمار کامل و فعالیت اخیر
- 👥 **مدیریت کاربران** — مشاهده، مسدود و رفع مسدودی
- 🔗 **مدیریت لینک‌ها** — ساخت، مسدود، حذف لینک
- 👁️ **فضول‌گیری‌ها** — تاریخچه کامل بازدیدها
- 💬 **چت با کاربران** — ارسال پیام متنی، عکس، فایل به هر کاربر + حذف پیام
- 📝 **ویرایش پیام‌های ربات** — تنظیم تمام متن‌های ربات از پنل
- ⚙️ **تنظیمات** — توکن، webhook، قابلیت‌ها
- 📋 **لاگ‌ها** — تاریخچه کامل عملیات ربات

---

## 🚀 راه‌اندازی

### پیش‌نیازها
- Python 3.10+
- Node.js 18+

---

## 📱 گرفتن توکن ربات از BotFather

### مرحله ۱: ساخت ربات جدید
1. تلگرام رو باز کن و **@BotFather** رو سرچ کن
2. `/newbot` بزن
3. اسم ربات رو وارد کن (مثلاً: `فضولگیر من`)
4. یوزرنیم ربات رو وارد کن — **باید به `bot` ختم بشه** (مثلاً: `my_foozoolgir_bot`)
5. BotFather یک **توکن** برات میفرسته مثل این:
   ```
   1234567890:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghi
   ```

### مرحله ۲: دریافت Chat ID ادمین
برو تو تلگرام **@userinfobot** رو پیدا کن، `/start` بزن — Chat ID ات رو بهت میده.

---

## ⚙️ نصب و راه‌اندازی Backend

### ۱. رفتن به پوشه backend
```bash
cd backend
```

### ۲. ساخت محیط مجازی Python
```bash
python -m venv venv
source venv/bin/activate   # Linux/Mac
# یا
venv\Scripts\activate      # Windows
```

### ۳. نصب وابستگی‌ها
```bash
pip install -r requirements.txt
```

### ۴. تنظیم محیط
```bash
cp .env.example .env
```
فایل `.env` رو باز کن و تنظیم کن:

```env
BOT_TOKEN=1234567890:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghi
BOT_USERNAME=my_foozoolgir_bot
ADMIN_TELEGRAM_ID=123456789
```

### ۵. اجرای ربات
```bash
# فقط ربات:
python bot.py

# ربات + API با هم:
python run.py
```

---

## 🖥️ راه‌اندازی پنل مدیریت (Frontend)

### ۱. نصب وابستگی‌ها
```bash
npm install
```

### ۲. اجرای Development
```bash
npm run dev
```
پنل در `http://localhost:5173` باز می‌شه.

### ۳. Build برای Production
```bash
npm run build
```

---

## 📖 دستورات ربات

| دستور | توضیح |
|-------|-------|
| `/start` | شروع ربات |
| `/getlink` | دریافت لینک اختصاصی جدید |
| `/mylinks` | مشاهده و مدیریت لینک‌ها |
| `/stats` | آمار بازدیدهای لینک‌ها |
| `/deletelink [کد]` | حذف یک لینک |
| `/disablelink [کد]` | غیرفعال کردن لینک |
| `/enablelink [کد]` | فعال کردن مجدد لینک |
| `/help` | راهنمای کامل |

### دستورات ادمین
| دستور | توضیح |
|-------|-------|
| `/broadcast [متن]` | ارسال پیام به همه کاربران |
| `/block [telegram_id]` | مسدود کردن کاربر |
| `/unblock [telegram_id]` | رفع مسدودی |

---

## 🔗 API Endpoints

بعد از راه‌اندازی API، مستندات کامل در دسترسه:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

### مهم‌ترین endpoints:
```
GET  /api/stats              - آمار کلی
GET  /api/users              - لیست کاربران
POST /api/users/{id}/send    - ارسال پیام به کاربر
GET  /api/links              - لیست لینک‌ها
POST /api/links              - ساخت لینک جدید
GET  /api/detections         - تاریخچه فضول‌گیری‌ها
GET  /api/bot-messages       - پیام‌های ربات
PATCH /api/bot-messages/{id} - ویرایش پیام
GET  /api/logs               - لاگ‌های سیستم
```

---

## 🔧 تنظیمات پیشرفته

### Webhook (برای Production روی سرور)
```env
WEBHOOK_URL=https://your-domain.com
```

### حداکثر لینک برای هر کاربر
```env
MAX_LINKS_PER_USER=10
```

---

## 📁 ساختار پروژه

```
.
├── backend/
│   ├── bot.py          # هسته ربات تلگرام (python-telegram-bot)
│   ├── api.py          # FastAPI REST API
│   ├── database.py     # مدل‌های SQLAlchemy + SQLite
│   ├── config.py       # تنظیمات محیطی
│   ├── run.py          # اجرای همزمان ربات + API
│   ├── requirements.txt
│   └── .env.example
├── src/
│   ├── App.tsx          # کامپوننت اصلی React
│   ├── components/
│   │   ├── Sidebar.tsx        # منوی کناری
│   │   ├── Dashboard.tsx      # داشبورد
│   │   ├── UsersPage.tsx      # مدیریت کاربران
│   │   ├── LinksPage.tsx      # مدیریت لینک‌ها
│   │   ├── DetectionsPage.tsx # فضول‌گیری‌ها
│   │   ├── ChatPage.tsx       # چت با کاربران
│   │   ├── BotMessagesPage.tsx# ویرایش پیام‌های ربات
│   │   ├── BotSettingsPage.tsx# تنظیمات
│   │   └── LogsPage.tsx       # لاگ‌ها
│   ├── store/mockData.ts  # داده‌های نمونه برای demo
│   └── types/index.ts     # TypeScript types
└── README.md
```

---

## ⚠️ نکات مهم
- توکن ربات رو هرگز در GitHub یا جاهای عمومی نذار
- فایل `.env` رو به `.gitignore` اضافه کن
- برای production از HTTPS استفاده کن
- پنل React به صورت demo با داده‌های mock کار می‌کنه — برای اتصال واقعی، `src/store/mockData.ts` رو با API calls جایگزین کن

</div>
