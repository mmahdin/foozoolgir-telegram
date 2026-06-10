import { useState } from 'react';
import { Eye, Search, CheckCircle, XCircle } from 'lucide-react';
import { mockDetections } from '../store/mockData';
import { Detection } from '../types';
import { cn } from '../utils/cn';

export default function DetectionsPage() {
  const [detections] = useState(mockDetections);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'notified' | 'pending'>('all');

  const filtered = detections.filter(d => {
    const matchSearch =
      d.owner_name.includes(search) ||
      d.visitor_name.includes(search) ||
      d.link_code.includes(search);
    const matchFilter =
      filter === 'all' ? true :
      filter === 'notified' ? d.notified_owner && d.notified_visitor :
      !d.notified_owner || !d.notified_visitor;
    return matchSearch && matchFilter;
  });

  return (
    <div className="flex flex-col h-full fade-in">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Eye size={22} className="text-orange-400" />
            فضول‌گیری‌ها
            <span className="text-sm font-normal text-slate-400 mr-1">({detections.length} مورد)</span>
          </h1>
        </div>
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="جستجو در فضول‌گیری‌ها..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 pr-9"
            />
          </div>
          <div className="flex gap-1 bg-slate-800 rounded-xl p-1">
            {(['all', 'notified', 'pending'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  filter === f ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'
                )}
              >
                {f === 'all' ? 'همه' : f === 'notified' ? 'اطلاع داده شد' : 'در انتظار'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-3">
        {filtered.map(d => (
          <DetectionCard key={d.id} detection={d} />
        ))}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <Eye size={40} className="mb-3 opacity-30" />
            <p className="text-sm">فضول‌گیری‌ای یافت نشد</p>
          </div>
        )}
      </div>
    </div>
  );
}

function DetectionCard({ detection }: { detection: Detection }) {
  return (
    <div className="rounded-2xl p-4 border border-slate-800 hover:border-slate-700 transition-all" style={{ background: '#1e293b' }}>
      <div className="flex items-center gap-4">
        {/* Visitor */}
        <div className="flex flex-col items-center gap-1 min-w-24">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white font-bold text-lg">
            {detection.visitor_name.charAt(0)}
          </div>
          <div className="text-xs text-white font-medium text-center max-w-24 truncate">{detection.visitor_name}</div>
          <div className="text-xs text-slate-500 text-center">فضول 👀</div>
        </div>

        {/* Arrow & Action */}
        <div className="flex-1 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 w-full">
            <div className="flex-1 h-px bg-gradient-to-l from-orange-500 to-transparent" />
            <div className="flex items-center gap-1 bg-orange-500/10 border border-orange-500/20 rounded-xl px-3 py-1.5">
              <Eye size={12} className="text-orange-400" />
              <span className="text-xs text-orange-400 font-medium">پروفایل چک کرد</span>
            </div>
            <div className="flex-1 h-px bg-gradient-to-r from-purple-500 to-transparent" />
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="bg-slate-700/50 px-2 py-1 rounded-lg font-mono text-slate-400">
              🔗 {detection.link_code}
            </span>
            <span className="text-slate-500">
              {new Date(detection.detected_at).toLocaleString('fa-IR')}
            </span>
          </div>
          {/* Notifications */}
          <div className="flex gap-2">
            <div className={cn(
              'flex items-center gap-1 text-xs px-2 py-1 rounded-lg',
              detection.notified_owner
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-slate-700/50 text-slate-500'
            )}>
              {detection.notified_owner
                ? <CheckCircle size={11} />
                : <XCircle size={11} />
              }
              اطلاع به صاحب
            </div>
            <div className={cn(
              'flex items-center gap-1 text-xs px-2 py-1 rounded-lg',
              detection.notified_visitor
                ? 'bg-blue-500/10 text-blue-400'
                : 'bg-slate-700/50 text-slate-500'
            )}>
              {detection.notified_visitor
                ? <CheckCircle size={11} />
                : <XCircle size={11} />
              }
              اطلاع به فضول
            </div>
          </div>
        </div>

        {/* Owner */}
        <div className="flex flex-col items-center gap-1 min-w-24">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white font-bold text-lg">
            {detection.owner_name.charAt(0)}
          </div>
          <div className="text-xs text-white font-medium text-center max-w-24 truncate">{detection.owner_name}</div>
          <div className="text-xs text-slate-500 text-center">صاحب پروفایل</div>
        </div>
      </div>
    </div>
  );
}
