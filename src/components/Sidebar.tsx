import React from 'react';
import {
  LayoutDashboard,
  Users,
  Link2,
  Eye,
  MessageSquare,
  Settings,
  Bot,
  Shield,
  ChevronLeft,
  Activity,
  FileText,
} from 'lucide-react';
import { cn } from '../utils/cn';

export type Page =
  | 'dashboard'
  | 'users'
  | 'links'
  | 'detections'
  | 'chat'
  | 'messages'
  | 'bot-settings'
  | 'logs';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  botRunning: boolean;
  collapsed: boolean;
  onToggle: () => void;
}

const navItems: { page: Page; label: string; icon: React.ReactNode; badge?: number }[] = [
  { page: 'dashboard', label: 'داشبورد', icon: <LayoutDashboard size={20} /> },
  { page: 'users', label: 'کاربران', icon: <Users size={20} />, badge: 247 },
  { page: 'links', label: 'لینک‌ها', icon: <Link2 size={20} />, badge: 318 },
  { page: 'detections', label: 'فضول‌گیری‌ها', icon: <Eye size={20} />, badge: 23 },
  { page: 'chat', label: 'چت با کاربران', icon: <MessageSquare size={20} /> },
  { page: 'messages', label: 'پیام‌های ربات', icon: <FileText size={20} /> },
  { page: 'bot-settings', label: 'تنظیمات ربات', icon: <Settings size={20} /> },
  { page: 'logs', label: 'لاگ‌ها', icon: <Activity size={20} /> },
];

export default function Sidebar({ currentPage, onNavigate, botRunning, collapsed, onToggle }: SidebarProps) {
  return (
    <div
      className={cn(
        'flex flex-col h-full transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
      style={{ background: 'linear-gradient(180deg, #0f172a 0%, #162032 100%)', borderLeft: '1px solid #1e293b' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Bot size={20} className="text-white" />
            </div>
            <div>
              <div className="font-bold text-white text-sm">فضولگیر</div>
              <div className="text-xs text-slate-400">پنل مدیریت</div>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto">
            <Bot size={20} className="text-white" />
          </div>
        )}
        {!collapsed && (
          <button onClick={onToggle} className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800">
            <ChevronLeft size={18} />
          </button>
        )}
      </div>

      {/* Bot Status */}
      <div className={cn(
        'mx-3 mt-3 rounded-xl p-2.5 flex items-center gap-2',
        botRunning
          ? 'bg-emerald-500/10 border border-emerald-500/20'
          : 'bg-red-500/10 border border-red-500/20'
      )}>
        <div className={cn(
          'w-2 h-2 rounded-full pulse-dot',
          botRunning ? 'bg-emerald-400' : 'bg-red-400'
        )} />
        {!collapsed && (
          <span className={cn('text-xs font-medium', botRunning ? 'text-emerald-400' : 'text-red-400')}>
            {botRunning ? 'ربات فعال است' : 'ربات متوقف است'}
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar mt-2">
        {navItems.map((item) => {
          const isActive = currentPage === item.page;
          return (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200',
                isActive
                  ? 'bg-gradient-to-l from-blue-600/20 to-purple-600/20 text-white border border-blue-500/30 shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60',
                collapsed && 'justify-center px-2'
              )}
            >
              <span className={cn(isActive ? 'text-blue-400' : '')}>
                {item.icon}
              </span>
              {!collapsed && (
                <>
                  <span className="flex-1 text-right">{item.label}</span>
                  {item.badge && (
                    <span className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">
                      {item.badge.toLocaleString('fa-IR')}
                    </span>
                  )}
                </>
              )}
              {isActive && !collapsed && (
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className={cn(
        'p-3 border-t border-slate-800',
        collapsed ? 'text-center' : ''
      )}>
        <div className={cn(
          'flex items-center gap-2 px-2',
          collapsed ? 'justify-center' : ''
        )}>
          <Shield size={14} className="text-slate-500" />
          {!collapsed && <span className="text-xs text-slate-500">فضولگیر تلگرام v2.0</span>}
        </div>
      </div>
    </div>
  );
}
