import { useState } from 'react';
import { Settings, Bot, Key, Globe, Bell, Shield, Power, Eye, EyeOff, Save, CheckCircle, Loader, ExternalLink, Copy, AlertTriangle } from 'lucide-react';
import { mockBotConfig } from '../store/mockData';
import { BotConfig } from '../types';
import { cn } from '../utils/cn';

export default function BotSettingsPage() {
  const [config, setConfig] = useState<BotConfig>(mockBotConfig);
  const [showToken, setShowToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [botRunning, setBotRunning] = useState(config.is_running);

  const handleSave = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 1500));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const toggleBot = async () => {
    setBotRunning(prev => !prev);
    setConfig(prev => ({ ...prev, is_running: !prev.is_running }));
  };

  const copyToken = async () => {
    await navigator.clipboard.writeText(config.bot_token);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const ToggleSwitch = ({ value, onChange, label, desc, icon }: {
    value: boolean; onChange: (v: boolean) => void; label: string; desc?: string; icon?: React.ReactNode;
  }) => (
    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-800/50 hover:bg-slate-800/80 transition-colors">
      <div className="flex items-center gap-3">
        {icon && <div className="text-slate-400">{icon}</div>}
        <div>
          <div className="text-sm font-medium text-white">{label}</div>
          {desc && <div className="text-xs text-slate-500 mt-0.5">{desc}</div>}
        </div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={cn(
          'w-12 h-6 rounded-full transition-all duration-300 relative flex-shrink-0',
          value ? 'bg-blue-600' : 'bg-slate-600'
        )}
      >
        <div className={cn(
          'w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all duration-300 shadow',
          value ? 'right-0.5' : 'left-0.5'
        )} />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col h-full fade-in">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Settings size={22} className="text-slate-400" />
            تنظیمات ربات
          </h1>
          <button
            onClick={handleSave}
            disabled={saving}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all',
              saved
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            )}
          >
            {saving ? <Loader size={16} className="animate-spin" /> : saved ? <CheckCircle size={16} /> : <Save size={16} />}
            {saving ? 'در حال ذخیره...' : saved ? 'ذخیره شد!' : 'ذخیره تنظیمات'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
        <div className="max-w-2xl space-y-6">
          {/* Bot Status */}
          <div className="rounded-2xl p-5 border border-slate-800" style={{ background: '#1e293b' }}>
            <div className="flex items-center gap-2 mb-4">
              <Bot size={18} className="text-blue-400" />
              <h2 className="font-bold text-white">وضعیت ربات</h2>
            </div>

            <div className={cn(
              'rounded-xl p-4 border flex items-center justify-between mb-4',
              botRunning
                ? 'bg-emerald-500/5 border-emerald-500/20'
                : 'bg-red-500/5 border-red-500/20'
            )}>
              <div className="flex items-center gap-3">
                <div className={cn(
                  'w-3 h-3 rounded-full pulse-dot',
                  botRunning ? 'bg-emerald-400' : 'bg-red-400'
                )} />
                <div>
                  <div className={cn('font-medium', botRunning ? 'text-emerald-400' : 'text-red-400')}>
                    {botRunning ? 'ربات در حال اجرا است' : 'ربات متوقف شده'}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    @{config.bot_username}
                  </div>
                </div>
              </div>
              <button
                onClick={toggleBot}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all',
                  botRunning
                    ? 'bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20'
                    : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                )}
              >
                <Power size={14} />
                {botRunning ? 'متوقف کردن' : 'راه‌اندازی'}
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
              <AlertTriangle size={14} />
              <span>برای اجرای واقعی ربات باید backend/bot.py را روی سرور اجرا کنید</span>
            </div>
          </div>

          {/* Bot Token */}
          <div className="rounded-2xl p-5 border border-slate-800" style={{ background: '#1e293b' }}>
            <div className="flex items-center gap-2 mb-4">
              <Key size={18} className="text-yellow-400" />
              <h2 className="font-bold text-white">توکن ربات</h2>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">Bot Token (از @BotFather بگیر)</label>
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <input
                      type={showToken ? 'text' : 'password'}
                      value={config.bot_token}
                      onChange={e => setConfig(prev => ({ ...prev, bot_token: e.target.value }))}
                      className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500 pr-10 font-mono"
                      dir="ltr"
                      placeholder="123456789:ABC..."
                    />
                    <button
                      onClick={() => setShowToken(!showToken)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <button
                    onClick={copyToken}
                    className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-slate-300 hover:text-white transition-colors"
                  >
                    {copiedToken ? <CheckCircle size={16} className="text-emerald-400" /> : <Copy size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">یوزرنیم ربات</label>
                <div className="flex">
                  <span className="bg-slate-700 border border-l-0 border-slate-600 rounded-r-xl px-3 py-2.5 text-slate-400 text-sm">@</span>
                  <input
                    type="text"
                    value={config.bot_username}
                    onChange={e => setConfig(prev => ({ ...prev, bot_username: e.target.value }))}
                    className="flex-1 bg-slate-700 border border-slate-600 rounded-l-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500"
                    dir="ltr"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">آی‌دی ادمین (Chat ID)</label>
                <input
                  type="number"
                  value={config.admin_id}
                  onChange={e => setConfig(prev => ({ ...prev, admin_id: Number(e.target.value) }))}
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-500 font-mono"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Webhook */}
          <div className="rounded-2xl p-5 border border-slate-800" style={{ background: '#1e293b' }}>
            <div className="flex items-center gap-2 mb-4">
              <Globe size={18} className="text-purple-400" />
              <h2 className="font-bold text-white">وب‌هوک (اختیاری)</h2>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">آدرس Webhook (خالی = polling mode)</label>
              <input
                type="url"
                value={config.webhook_url || ''}
                onChange={e => setConfig(prev => ({ ...prev, webhook_url: e.target.value || null }))}
                className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500 font-mono"
                dir="ltr"
                placeholder="https://your-domain.com/webhook"
              />
            </div>
          </div>

          {/* Features */}
          <div className="rounded-2xl p-5 border border-slate-800" style={{ background: '#1e293b' }}>
            <div className="flex items-center gap-2 mb-4">
              <Settings size={18} className="text-slate-400" />
              <h2 className="font-bold text-white">تنظیمات قابلیت‌ها</h2>
            </div>
            <div className="space-y-2">
              <ToggleSwitch
                value={config.welcome_enabled}
                onChange={v => setConfig(prev => ({ ...prev, welcome_enabled: v }))}
                label="پیام خوش‌آمدگویی"
                desc="هنگام /start پیام خوش‌آمد ارسال شود"
                icon={<Bot size={16} />}
              />
              <ToggleSwitch
                value={config.notifications_enabled}
                onChange={v => setConfig(prev => ({ ...prev, notifications_enabled: v }))}
                label="اطلاع‌رسانی‌ها"
                desc="هنگام کلیک روی لینک به هر دو طرف اطلاع داده شود"
                icon={<Bell size={16} />}
              />
              <ToggleSwitch
                value={config.auto_block_suspicious}
                onChange={v => setConfig(prev => ({ ...prev, auto_block_suspicious: v }))}
                label="مسدودسازی خودکار مشکوک‌ها"
                desc="اگر کاربری خیلی زیاد لینک کلیک کند به صورت خودکار مسدود شود"
                icon={<Shield size={16} />}
              />
            </div>
          </div>

          {/* How to get token */}
          <div className="rounded-2xl p-5 border border-blue-500/20 bg-blue-500/5">
            <div className="flex items-center gap-2 mb-3">
              <Bot size={18} className="text-blue-400" />
              <h2 className="font-medium text-blue-400">چطور توکن بگیرم؟</h2>
            </div>
            <ol className="space-y-2 text-sm text-slate-300">
              <li className="flex gap-2">
                <span className="text-blue-400 font-bold flex-shrink-0">۱.</span>
                <span>در تلگرام <span className="text-blue-400 font-mono">@BotFather</span> رو پیدا کن</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-400 font-bold flex-shrink-0">۲.</span>
                <span>دستور <span className="font-mono text-purple-400">/newbot</span> رو بزن</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-400 font-bold flex-shrink-0">۳.</span>
                <span>اسم و یوزرنیم ربات رو وارد کن (یوزرنیم باید به bot ختم بشه)</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-400 font-bold flex-shrink-0">۴.</span>
                <span>توکنی که داد رو اینجا وارد کن</span>
              </li>
            </ol>
            <a
              href="https://t.me/BotFather"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 mt-3 text-sm text-blue-400 hover:text-blue-300 transition-colors"
            >
              <ExternalLink size={14} />
              رفتن به @BotFather
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
