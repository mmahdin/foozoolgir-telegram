import { useState } from 'react';
import { Link2, Search, Shield, ShieldOff, Trash2, Copy, CheckCircle, Eye, Plus, X, ToggleLeft, ToggleRight, User, Clock, Hash } from 'lucide-react';
import { mockLinks } from '../store/mockData';
import { TrackingLink } from '../types';
import { cn } from '../utils/cn';

export default function LinksPage() {
  const [links, setLinks] = useState(mockLinks);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'blocked' | 'inactive'>('all');
  const [selectedLink, setSelectedLink] = useState<TrackingLink | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  const filtered = links.filter(l => {
    const matchSearch =
      l.code.includes(search) ||
      l.owner_name.includes(search) ||
      (l.label || '').includes(search);
    const matchFilter =
      filter === 'all' ? true :
      filter === 'active' ? l.is_active && !l.is_blocked :
      filter === 'blocked' ? l.is_blocked :
      !l.is_active;
    return matchSearch && matchFilter;
  });

  const toggleBlock = (id: number) => {
    setLinks(prev => prev.map(l => l.id === id ? { ...l, is_blocked: !l.is_blocked, is_active: l.is_blocked ? l.is_active : false } : l));
  };

  const toggleActive = (id: number) => {
    setLinks(prev => prev.map(l => l.id === id && !l.is_blocked ? { ...l, is_active: !l.is_active } : l));
  };

  const deleteLink = (id: number) => {
    setLinks(prev => prev.filter(l => l.id !== id));
    if (selectedLink?.id === id) setSelectedLink(null);
  };

  const copyLink = async (link: TrackingLink) => {
    await navigator.clipboard.writeText(link.full_link);
    setCopied(link.id);
    setTimeout(() => setCopied(null), 2000);
  };

  const getStatusBadge = (link: TrackingLink) => {
    if (link.is_blocked) return <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-md">مسدود</span>;
    if (!link.is_active) return <span className="text-xs bg-slate-500/10 text-slate-400 border border-slate-500/20 px-2 py-0.5 rounded-md">غیرفعال</span>;
    return <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md">فعال</span>;
  };

  return (
    <div className="flex h-full fade-in">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Link2 size={22} className="text-purple-400" />
              لینک‌های ردیابی
              <span className="text-sm font-normal text-slate-400 mr-1">({links.length} لینک)</span>
            </h1>
            <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors">
              <Plus size={16} />
              لینک جدید
            </button>
          </div>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو در لینک‌ها..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 pr-9"
              />
            </div>
            <div className="flex gap-1 bg-slate-800 rounded-xl p-1">
              {(['all', 'active', 'inactive', 'blocked'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                    filter === f ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                  )}
                >
                  {f === 'all' ? 'همه' : f === 'active' ? 'فعال' : f === 'inactive' ? 'غیرفعال' : 'مسدود'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Table Header */}
          <div className="grid grid-cols-12 gap-2 px-5 py-2.5 text-xs text-slate-500 border-b border-slate-800/50 sticky top-0 bg-slate-900 z-10">
            <div className="col-span-2">کد لینک</div>
            <div className="col-span-3">صاحب لینک</div>
            <div className="col-span-2">برچسب</div>
            <div className="col-span-1 text-center">کلیک</div>
            <div className="col-span-2 text-center">وضعیت</div>
            <div className="col-span-2 text-center">عملیات</div>
          </div>

          {filtered.map(link => (
            <div
              key={link.id}
              className={cn(
                'grid grid-cols-12 gap-2 px-5 py-3.5 border-b border-slate-800/40 hover:bg-slate-800/20 transition-colors cursor-pointer items-center',
                selectedLink?.id === link.id && 'bg-purple-500/5 border-r-2 border-r-purple-500'
              )}
              onClick={() => setSelectedLink(link)}
            >
              <div className="col-span-2 font-mono text-sm text-slate-300">{link.code}</div>
              <div className="col-span-3 flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold">
                  {link.owner_name.charAt(0)}
                </div>
                <span className="text-sm text-white truncate">{link.owner_name}</span>
              </div>
              <div className="col-span-2 text-sm text-slate-400 truncate">{link.label || '-'}</div>
              <div className="col-span-1 text-center">
                <span className="text-sm font-bold text-white">{link.click_count.toLocaleString('fa-IR')}</span>
              </div>
              <div className="col-span-2 flex justify-center">
                {getStatusBadge(link)}
              </div>
              <div className="col-span-2 flex items-center justify-center gap-1">
                <button
                  onClick={e => { e.stopPropagation(); copyLink(link); }}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                  title="کپی لینک"
                >
                  {copied === link.id ? <CheckCircle size={14} className="text-emerald-400" /> : <Copy size={14} />}
                </button>
                <button
                  onClick={e => { e.stopPropagation(); toggleActive(link.id); }}
                  className={cn(
                    'p-1.5 rounded-lg transition-colors',
                    link.is_active && !link.is_blocked
                      ? 'hover:bg-slate-700 text-emerald-400 hover:text-emerald-300'
                      : 'hover:bg-slate-700 text-slate-500 hover:text-slate-400'
                  )}
                  title={link.is_active ? 'غیرفعال کردن' : 'فعال کردن'}
                >
                  {link.is_active && !link.is_blocked ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                </button>
                <button
                  onClick={e => { e.stopPropagation(); toggleBlock(link.id); }}
                  className={cn(
                    'p-1.5 rounded-lg transition-colors',
                    link.is_blocked
                      ? 'text-red-400 hover:bg-red-500/10'
                      : 'text-slate-400 hover:bg-slate-700 hover:text-red-400'
                  )}
                  title={link.is_blocked ? 'رفع مسدودی' : 'مسدود کردن'}
                >
                  {link.is_blocked ? <ShieldOff size={14} /> : <Shield size={14} />}
                </button>
                <button
                  onClick={e => { e.stopPropagation(); deleteLink(link.id); }}
                  className="p-1.5 rounded-lg hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors"
                  title="حذف"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Link2 size={40} className="mb-3 opacity-30" />
              <p className="text-sm">لینکی یافت نشد</p>
            </div>
          )}
        </div>
      </div>

      {/* Detail Panel */}
      {selectedLink && (
        <div className="w-80 border-r border-slate-800 flex flex-col" style={{ background: '#162032' }}>
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-white text-sm">جزئیات لینک</h3>
            <button onClick={() => setSelectedLink(null)} className="text-slate-400 hover:text-white">
              <X size={16} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center mx-auto mb-3">
                <Link2 size={28} className="text-white" />
              </div>
              <div className="font-mono text-lg font-bold text-white">{selectedLink.code}</div>
              {selectedLink.label && <div className="text-slate-400 text-sm mt-1">{selectedLink.label}</div>}
              <div className="mt-2">{getStatusBadge(selectedLink)}</div>
            </div>

            <div className="p-3 bg-slate-800/50 rounded-xl break-all">
              <div className="text-xs text-slate-400 mb-1">لینک کامل:</div>
              <div className="text-xs font-mono text-blue-400">{selectedLink.full_link}</div>
            </div>

            <div className="space-y-2">
              {[
                { icon: <User size={14} />, label: 'صاحب لینک', value: selectedLink.owner_name },
                { icon: <Hash size={14} />, label: 'آی‌دی تلگرام', value: selectedLink.owner_telegram_id },
                { icon: <Eye size={14} />, label: 'تعداد کلیک', value: `${selectedLink.click_count} بار` },
                { icon: <Clock size={14} />, label: 'ایجاد شده', value: new Date(selectedLink.created_at).toLocaleDateString('fa-IR') },
                { icon: <Clock size={14} />, label: 'آخرین کلیک', value: selectedLink.last_clicked ? new Date(selectedLink.last_clicked).toLocaleDateString('fa-IR') : 'هرگز' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/50">
                  <div className="flex items-center gap-2 text-slate-400 text-xs">
                    {item.icon}
                    {item.label}
                  </div>
                  <span className="text-white text-sm font-medium">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <button
                onClick={() => copyLink(selectedLink)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium transition-colors"
              >
                <Copy size={16} />
                کپی لینک
              </button>
              <button
                onClick={() => toggleBlock(selectedLink.id)}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-colors border',
                  selectedLink.is_blocked
                    ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                    : 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                )}
              >
                {selectedLink.is_blocked ? <ShieldOff size={16} /> : <Shield size={16} />}
                {selectedLink.is_blocked ? 'رفع مسدودی' : 'مسدود کردن'}
              </button>
              <button
                onClick={() => deleteLink(selectedLink.id)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-sm font-medium transition-colors"
              >
                <Trash2 size={16} />
                حذف لینک
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
