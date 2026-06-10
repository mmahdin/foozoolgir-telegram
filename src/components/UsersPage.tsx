import { useState } from 'react';
import { Users, Search, Shield, ShieldOff, MessageSquare, Link2, Eye, MoreVertical, X, User, Clock, Hash } from 'lucide-react';
import { mockUsers } from '../store/mockData';
import { User as UserType } from '../types';
import { cn } from '../utils/cn';

const getAvatar = (user: UserType) => {
  const colors = [
    'from-blue-400 to-blue-600',
    'from-purple-400 to-purple-600',
    'from-emerald-400 to-emerald-600',
    'from-orange-400 to-orange-600',
    'from-pink-400 to-pink-600',
    'from-cyan-400 to-cyan-600',
  ];
  return colors[user.id % colors.length];
};

export default function UsersPage({ onChat }: { onChat: (userId: number) => void }) {
  const [users, setUsers] = useState(mockUsers);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
  const [menuOpen, setMenuOpen] = useState<number | null>(null);

  const filtered = users.filter(u => {
    const matchSearch =
      u.first_name.includes(search) ||
      (u.last_name || '').includes(search) ||
      (u.username || '').toLowerCase().includes(search.toLowerCase()) ||
      String(u.telegram_id).includes(search);
    const matchFilter =
      filter === 'all' ? true :
      filter === 'active' ? !u.is_blocked :
      u.is_blocked;
    return matchSearch && matchFilter;
  });

  const toggleBlock = (id: number) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, is_blocked: !u.is_blocked } : u));
    setMenuOpen(null);
    if (selectedUser?.id === id) {
      setSelectedUser(prev => prev ? { ...prev, is_blocked: !prev.is_blocked } : null);
    }
  };

  return (
    <div className="flex h-full fade-in">
      {/* List */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Users size={22} className="text-blue-400" />
              کاربران
              <span className="text-sm font-normal text-slate-400 mr-1">({users.length.toLocaleString('fa-IR')} نفر)</span>
            </h1>
          </div>

          {/* Search & Filter */}
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو در کاربران..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 pr-9"
              />
            </div>
            <div className="flex gap-1 bg-slate-800 rounded-xl p-1">
              {(['all', 'active', 'blocked'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                    filter === f ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  )}
                >
                  {f === 'all' ? 'همه' : f === 'active' ? 'فعال' : 'مسدود'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {filtered.map(user => (
            <div
              key={user.id}
              className={cn(
                'flex items-center gap-3 p-4 border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors cursor-pointer',
                selectedUser?.id === user.id && 'bg-blue-500/5 border-r-2 border-r-blue-500'
              )}
              onClick={() => setSelectedUser(user)}
            >
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${getAvatar(user)} flex items-center justify-center text-white font-bold text-sm`}>
                  {user.first_name.charAt(0)}
                </div>
                {user.is_blocked && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 border-2 border-slate-900 flex items-center justify-center">
                    <X size={8} className="text-white" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white text-sm">{user.first_name} {user.last_name}</span>
                  {user.is_blocked && (
                    <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded-md">مسدود</span>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                  {user.username && <span>@{user.username}</span>}
                  <span className="text-slate-600">•</span>
                  <span>{user.telegram_id}</span>
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-3 text-xs text-slate-500 flex-shrink-0">
                <span className="flex items-center gap-1">
                  <Link2 size={11} />
                  {user.total_links}
                </span>
                <span className="flex items-center gap-1">
                  <Eye size={11} />
                  {user.total_detections}
                </span>
              </div>

              {/* Actions */}
              <div className="relative flex-shrink-0">
                <button
                  onClick={e => { e.stopPropagation(); setMenuOpen(menuOpen === user.id ? null : user.id); }}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                >
                  <MoreVertical size={15} />
                </button>
                {menuOpen === user.id && (
                  <div className="absolute left-0 top-8 z-50 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl min-w-40 overflow-hidden">
                    <button
                      onClick={e => { e.stopPropagation(); onChat(user.id); setMenuOpen(null); }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition-colors text-right"
                    >
                      <MessageSquare size={14} />
                      ارسال پیام
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); toggleBlock(user.id); }}
                      className={cn(
                        'w-full flex items-center gap-2 px-4 py-2.5 text-sm transition-colors text-right',
                        user.is_blocked
                          ? 'text-emerald-400 hover:bg-emerald-500/10'
                          : 'text-red-400 hover:bg-red-500/10'
                      )}
                    >
                      {user.is_blocked ? <ShieldOff size={14} /> : <Shield size={14} />}
                      {user.is_blocked ? 'رفع مسدودی' : 'مسدود کردن'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Users size={40} className="mb-3 opacity-30" />
              <p className="text-sm">کاربری یافت نشد</p>
            </div>
          )}
        </div>
      </div>

      {/* User Detail Panel */}
      {selectedUser && (
        <div className="w-80 border-r border-slate-800 flex flex-col" style={{ background: '#162032' }}>
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-white text-sm">جزئیات کاربر</h3>
            <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-white">
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
            {/* Avatar */}
            <div className="flex flex-col items-center gap-3">
              <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${getAvatar(selectedUser)} flex items-center justify-center text-white font-bold text-2xl`}>
                {selectedUser.first_name.charAt(0)}
              </div>
              <div className="text-center">
                <div className="font-bold text-white">{selectedUser.first_name} {selectedUser.last_name}</div>
                {selectedUser.username && <div className="text-sm text-slate-400">@{selectedUser.username}</div>}
              </div>
              <span className={cn(
                'text-xs px-3 py-1 rounded-full border font-medium',
                selectedUser.is_blocked
                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              )}>
                {selectedUser.is_blocked ? '🚫 مسدود' : '✅ فعال'}
              </span>
            </div>

            {/* Details */}
            <div className="space-y-2">
              {[
                { icon: <Hash size={14} />, label: 'شناسه تلگرام', value: selectedUser.telegram_id },
                { icon: <User size={14} />, label: 'یوزرنیم', value: selectedUser.username ? `@${selectedUser.username}` : 'ندارد' },
                { icon: <Clock size={14} />, label: 'عضو شده', value: new Date(selectedUser.created_at).toLocaleDateString('fa-IR') },
                { icon: <Clock size={14} />, label: 'آخرین فعالیت', value: selectedUser.last_active ? new Date(selectedUser.last_active).toLocaleDateString('fa-IR') : 'نامشخص' },
                { icon: <Link2 size={14} />, label: 'تعداد لینک‌ها', value: selectedUser.total_links },
                { icon: <Eye size={14} />, label: 'تعداد فضول‌گیری', value: selectedUser.total_detections },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/50">
                  <div className="flex items-center gap-2 text-slate-400 text-xs">
                    {item.icon}
                    {item.label}
                  </div>
                  <span className="text-white text-sm font-medium">{String(item.value)}</span>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <button
                onClick={() => { onChat(selectedUser.id); }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
              >
                <MessageSquare size={16} />
                ارسال پیام
              </button>
              <button
                onClick={() => toggleBlock(selectedUser.id)}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-colors border',
                  selectedUser.is_blocked
                    ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                    : 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                )}
              >
                {selectedUser.is_blocked ? <ShieldOff size={16} /> : <Shield size={16} />}
                {selectedUser.is_blocked ? 'رفع مسدودی' : 'مسدود کردن'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
