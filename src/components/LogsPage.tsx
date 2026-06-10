import { useState } from 'react';
import { Activity, Search, Download, RefreshCw } from 'lucide-react';
import { cn } from '../utils/cn';

type LogLevel = 'info' | 'warn' | 'error' | 'success';

interface LogEntry {
  id: number;
  timestamp: string;
  level: LogLevel;
  message: string;
  details?: string;
  user?: string;
}

const mockLogs: LogEntry[] = [
  { id: 1, timestamp: '2024-12-21T11:58:00Z', level: 'success', message: 'کاربر جواد کریمی لینک abc123xyz کلیک کرد', details: 'visitor_id=987654321', user: 'reza_ahmadi' },
  { id: 2, timestamp: '2024-12-21T11:55:00Z', level: 'info', message: 'پیام اطلاع‌رسانی برای جواد کریمی ارسال شد', details: 'message_id=50201' },
  { id: 3, timestamp: '2024-12-21T11:52:00Z', level: 'info', message: 'کاربر جدید ثبت‌نام کرد: نازنین کمالی', details: 'telegram_id=101010101', user: 'nazanin_k' },
  { id: 4, timestamp: '2024-12-21T11:45:00Z', level: 'warn', message: 'تلاش برای استفاده از لینک مسدود شده ghi789rst', user: 'unknown' },
  { id: 5, timestamp: '2024-12-21T11:30:00Z', level: 'success', message: 'لینک def456uvw ایجاد شد', details: 'owner=reza_ahmadi', user: 'reza_ahmadi' },
  { id: 6, timestamp: '2024-12-21T11:15:00Z', level: 'error', message: 'خطا در ارسال پیام به کاربر 444555666', details: 'Error: Forbidden: bot was blocked by the user' },
  { id: 7, timestamp: '2024-12-21T11:00:00Z', level: 'info', message: 'ربات با موفقیت راه‌اندازی شد', details: 'polling mode' },
  { id: 8, timestamp: '2024-12-21T10:55:00Z', level: 'warn', message: 'تعداد زیاد کلیک از IP مشکوک', details: 'ip=192.168.1.100, count=15' },
  { id: 9, timestamp: '2024-12-21T10:40:00Z', level: 'success', message: 'کاربر علی حسینی مسدود شد توسط ادمین', details: 'admin_action=block', user: 'ali_hosseini' },
  { id: 10, timestamp: '2024-12-21T10:30:00Z', level: 'info', message: 'پیام‌های ربات بروزرسانی شدند', details: '8 messages updated' },
  { id: 11, timestamp: '2024-12-21T10:20:00Z', level: 'success', message: 'مهدی رضایی /getlink زد و لینک دریافت کرد', user: 'mahdi_r' },
  { id: 12, timestamp: '2024-12-21T10:10:00Z', level: 'info', message: 'آمار روزانه محاسبه شد: ۲۳ فضول‌گیری', details: 'date=2024-12-21' },
  { id: 13, timestamp: '2024-12-21T10:00:00Z', level: 'error', message: 'خطا در اتصال به سرور تلگرام', details: 'Retry attempt 3/5' },
  { id: 14, timestamp: '2024-12-21T09:50:00Z', level: 'success', message: 'اتصال مجدد به تلگرام برقرار شد' },
  { id: 15, timestamp: '2024-12-21T09:30:00Z', level: 'info', message: 'رضا احمدی پروفایل جواد کریمی رو چک کرد', details: 'link=abc123xyz', user: 'reza_ahmadi' },
];

const levelConfig = {
  info: { label: 'اطلاعات', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-400' },
  warn: { label: 'هشدار', color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20', dot: 'bg-yellow-400' },
  error: { label: 'خطا', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', dot: 'bg-red-400' },
  success: { label: 'موفق', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', dot: 'bg-emerald-400' },
};

export default function LogsPage() {
  const [logs] = useState(mockLogs);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<LogLevel | 'all'>('all');
  const [autoRefresh, setAutoRefresh] = useState(false);

  const filtered = logs.filter(l => {
    const matchSearch = l.message.includes(search) || (l.details || '').includes(search) || (l.user || '').includes(search);
    const matchLevel = levelFilter === 'all' || l.level === levelFilter;
    return matchSearch && matchLevel;
  });

  const exportLogs = () => {
    const content = filtered.map(l =>
      `[${new Date(l.timestamp).toLocaleString('fa-IR')}] [${l.level.toUpperCase()}] ${l.message}${l.details ? ' | ' + l.details : ''}`
    ).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bot-logs.txt';
    a.click();
  };

  return (
    <div className="flex flex-col h-full fade-in">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity size={22} className="text-blue-400" />
            لاگ‌های ربات
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border',
                autoRefresh
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              )}
            >
              <RefreshCw size={13} className={autoRefresh ? 'animate-spin' : ''} />
              {autoRefresh ? 'در حال بروزرسانی' : 'رفرش خودکار'}
            </button>
            <button
              onClick={exportLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600 transition-all"
            >
              <Download size={13} />
              دانلود لاگ
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-3 mb-4">
          {(Object.entries(levelConfig) as [LogLevel, typeof levelConfig.info][]).map(([level, cfg]) => (
            <div key={level} className={cn('flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl border cursor-pointer transition-all', cfg.bg, cfg.color, levelFilter === level && 'ring-1 ring-current')}
              onClick={() => setLevelFilter(levelFilter === level ? 'all' : level)}>
              <div className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
              {cfg.label}: {logs.filter(l => l.level === level).length}
            </div>
          ))}
        </div>

        <div className="relative">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="جستجو در لاگ‌ها..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 pr-9"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2 font-mono text-xs">
        {filtered.map(log => {
          const cfg = levelConfig[log.level];
          return (
            <div key={log.id} className={cn('rounded-xl p-3 border flex gap-3 items-start', cfg.bg)}>
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5 ${cfg.dot}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-slate-500">
                    {new Date(log.timestamp).toLocaleString('fa-IR')}
                  </span>
                  <span className={cn('px-1.5 py-0.5 rounded text-xs font-sans font-medium border', cfg.bg, cfg.color)}>
                    {cfg.label}
                  </span>
                  {log.user && (
                    <span className="text-slate-500">@{log.user}</span>
                  )}
                </div>
                <div className="text-slate-200 font-sans text-sm">{log.message}</div>
                {log.details && (
                  <div className="text-slate-500 mt-0.5 break-all">{log.details}</div>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 font-sans">
            <Activity size={40} className="mb-3 opacity-30" />
            <p className="text-sm">لاگی یافت نشد</p>
          </div>
        )}
      </div>
    </div>
  );
}
