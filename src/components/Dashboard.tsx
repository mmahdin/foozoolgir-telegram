import React from 'react';
import { Users, Link2, Eye, MessageSquare, TrendingUp, Activity, Shield, Zap, AlertTriangle, CheckCircle } from 'lucide-react';
import { mockStats, mockDetections, mockLinks } from '../store/mockData';

const StatCard = ({
  icon, label, value, sub, color, trend
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  trend?: number;
}) => (
  <div className="rounded-2xl p-5 border border-slate-800 hover:border-slate-700 transition-all duration-200 group"
    style={{ background: 'linear-gradient(135deg, #1e293b, #162032)' }}>
    <div className="flex items-start justify-between mb-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        {icon}
      </div>
      {trend !== undefined && (
        <span className={`text-xs px-2 py-1 rounded-lg font-medium ${trend >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
          {trend >= 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <div className="text-2xl font-bold text-white mb-1">{typeof value === 'number' ? value.toLocaleString('fa-IR') : value}</div>
    <div className="text-slate-400 text-sm">{label}</div>
    {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
  </div>
);

const RecentDetection = ({ detection }: { detection: typeof mockDetections[0] }) => (
  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-800/50 transition-colors">
    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
      {detection.visitor_name.charAt(0)}
    </div>
    <div className="flex-1 min-w-0">
      <div className="text-sm font-medium text-white truncate">
        <span className="text-blue-400">{detection.visitor_name}</span>
        <span className="text-slate-400"> پروفایل </span>
        <span className="text-purple-400">{detection.owner_name}</span>
        <span className="text-slate-400"> رو چک کرد</span>
      </div>
      <div className="text-xs text-slate-500 mt-0.5">
        {new Date(detection.detected_at).toLocaleString('fa-IR')}
      </div>
    </div>
    <div className="flex gap-1">
      {detection.notified_owner && (
        <span className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center" title="صاحب لینک مطلع شد">
          <CheckCircle size={12} className="text-emerald-400" />
        </span>
      )}
    </div>
  </div>
);

export default function Dashboard({ onNavigate }: { onNavigate: (p: any) => void }) {
  const stats = mockStats;

  return (
    <div className="p-6 space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">داشبورد</h1>
          <p className="text-slate-400 text-sm mt-1">خلاصه عملکرد ربات فضولگیر</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" />
          <span className="text-emerald-400 text-sm font-medium">ربات آنلاین است</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users size={22} className="text-blue-400" />}
          label="کل کاربران"
          value={stats.total_users}
          sub={`${stats.active_users} فعال`}
          color="bg-blue-500/10"
          trend={12}
        />
        <StatCard
          icon={<Link2 size={22} className="text-purple-400" />}
          label="کل لینک‌ها"
          value={stats.total_links}
          sub={`${stats.active_links} فعال`}
          color="bg-purple-500/10"
          trend={8}
        />
        <StatCard
          icon={<Eye size={22} className="text-orange-400" />}
          label="کل فضول‌گیری‌ها"
          value={stats.total_detections}
          sub={`${stats.detections_today} امروز`}
          color="bg-orange-500/10"
          trend={23}
        />
        <StatCard
          icon={<MessageSquare size={22} className="text-emerald-400" />}
          label="پیام‌های امروز"
          value={stats.messages_today}
          color="bg-emerald-500/10"
          trend={5}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl p-4 border border-slate-800" style={{ background: '#1e293b' }}>
          <div className="flex items-center gap-2 mb-3">
            <Shield size={16} className="text-red-400" />
            <span className="text-sm text-slate-400">کاربران مسدود</span>
          </div>
          <div className="text-xl font-bold text-white">{stats.blocked_users.toLocaleString('fa-IR')}</div>
          <div className="text-xs text-slate-500 mt-1">از {stats.total_users} نفر</div>
          <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 rounded-full" style={{ width: `${(stats.blocked_users / stats.total_users) * 100}%` }} />
          </div>
        </div>
        <div className="rounded-2xl p-4 border border-slate-800" style={{ background: '#1e293b' }}>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-yellow-400" />
            <span className="text-sm text-slate-400">لینک‌های مسدود</span>
          </div>
          <div className="text-xl font-bold text-white">{stats.blocked_links.toLocaleString('fa-IR')}</div>
          <div className="text-xs text-slate-500 mt-1">از {stats.total_links} لینک</div>
          <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${(stats.blocked_links / stats.total_links) * 100}%` }} />
          </div>
        </div>
        <div className="rounded-2xl p-4 border border-slate-800" style={{ background: '#1e293b' }}>
          <div className="flex items-center gap-2 mb-3">
            <Zap size={16} className="text-blue-400" />
            <span className="text-sm text-slate-400">نرخ موفقیت اطلاع‌رسانی</span>
          </div>
          <div className="text-xl font-bold text-white">۹۸٪</div>
          <div className="text-xs text-slate-500 mt-1">پیام‌های ارسال شده</div>
          <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: '98%' }} />
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Detections */}
        <div className="rounded-2xl p-5 border border-slate-800" style={{ background: '#1e293b' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Eye size={18} className="text-orange-400" />
              آخرین فضول‌گیری‌ها
            </h2>
            <button onClick={() => onNavigate('detections')} className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
              مشاهده همه
            </button>
          </div>
          <div className="space-y-1">
            {mockDetections.slice(0, 4).map(d => (
              <RecentDetection key={d.id} detection={d} />
            ))}
          </div>
        </div>

        {/* Top Links */}
        <div className="rounded-2xl p-5 border border-slate-800" style={{ background: '#1e293b' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-white flex items-center gap-2">
              <TrendingUp size={18} className="text-purple-400" />
              پرکلیک‌ترین لینک‌ها
            </h2>
            <button onClick={() => onNavigate('links')} className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
              مشاهده همه
            </button>
          </div>
          <div className="space-y-3">
            {[...mockLinks].sort((a, b) => b.click_count - a.click_count).slice(0, 4).map((link, idx) => (
              <div key={link.id} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white font-medium truncate">{link.owner_name}</div>
                  <div className="text-xs text-slate-500 font-mono">{link.code}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-white">{link.click_count.toLocaleString('fa-IR')}</div>
                  <div className="text-xs text-slate-500">کلیک</div>
                </div>
                <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
                    style={{ width: `${(link.click_count / 50) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="rounded-2xl p-5 border border-slate-800" style={{ background: '#1e293b' }}>
        <div className="flex items-center gap-2 mb-4">
          <Activity size={18} className="text-blue-400" />
          <h2 className="font-bold text-white">فعالیت اخیر ربات</h2>
        </div>
        <div className="space-y-2">
          {[
            { time: '۲ دقیقه پیش', text: 'جواد کریمی از ربات /getlink گرفت', type: 'link', color: 'text-blue-400' },
            { time: '۵ دقیقه پیش', text: 'رضا احمدی پروفایل جواد کریمی رو چک کرد', type: 'detect', color: 'text-orange-400' },
            { time: '۱۲ دقیقه پیش', text: 'کاربر جدید نازنین کمالی ثبت‌نام کرد', type: 'user', color: 'text-emerald-400' },
            { time: '۲۸ دقیقه پیش', text: 'لینک jkl012mno بلاک شد', type: 'block', color: 'text-red-400' },
            { time: '۴۵ دقیقه پیش', text: 'مهدی رضایی لینک جدید ایجاد کرد', type: 'link', color: 'text-purple-400' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-700/30 transition-colors">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${item.color.replace('text-', 'bg-')}`} />
              <span className="text-sm text-slate-300 flex-1">{item.text}</span>
              <span className="text-xs text-slate-500 flex-shrink-0">{item.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
