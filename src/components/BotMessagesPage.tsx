import { useState } from 'react';
import { FileText, Edit3, Save, X, RefreshCw, Tag } from 'lucide-react';
import { mockBotMessages } from '../store/mockData';
import { BotMessage } from '../types';

export default function BotMessagesPage() {
  const [messages, setMessages] = useState(mockBotMessages);
  const [editing, setEditing] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [saved, setSaved] = useState<number | null>(null);

  const startEdit = (msg: BotMessage) => {
    setEditing(msg.id);
    setEditText(msg.text);
  };

  const saveEdit = (id: number) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, text: editText, updated_at: new Date().toISOString() } : m));
    setEditing(null);
    setSaved(id);
    setTimeout(() => setSaved(null), 2000);
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditText('');
  };

  const resetMessage = (msg: BotMessage) => {
    setMessages(prev => prev.map(m => m.id === msg.id ? mockBotMessages.find(bm => bm.id === msg.id) || m : m));
    if (editing === msg.id) setEditing(null);
  };

  return (
    <div className="flex flex-col h-full fade-in">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText size={22} className="text-blue-400" />
            پیام‌های ربات
          </h1>
          <div className="text-xs text-slate-400 bg-slate-800 px-3 py-1.5 rounded-xl">
            برای تغییر پیام‌های ربات اینجا ویرایش کنید
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-4">
        {messages.map(msg => (
          <div key={msg.id} className="rounded-2xl border border-slate-800 overflow-hidden" style={{ background: '#1e293b' }}>
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <FileText size={16} className="text-blue-400" />
                </div>
                <div>
                  <div className="font-medium text-white text-sm">{msg.label}</div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">{msg.key}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {saved === msg.id && (
                  <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-lg">
                    ✓ ذخیره شد
                  </span>
                )}
                <button
                  onClick={() => resetMessage(msg)}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-yellow-400 transition-colors"
                  title="بازگردانی به حالت پیش‌فرض"
                >
                  <RefreshCw size={14} />
                </button>
                {editing === msg.id ? (
                  <>
                    <button
                      onClick={() => saveEdit(msg.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                    >
                      <Save size={13} />
                      ذخیره
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => startEdit(msg)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white text-xs font-medium transition-colors"
                  >
                    <Edit3 size={13} />
                    ویرایش
                  </button>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="px-4 py-2 bg-slate-800/30 border-b border-slate-800/50">
              <p className="text-xs text-slate-500">{msg.description}</p>
            </div>

            {/* Variables */}
            {msg.variables.length > 0 && (
              <div className="px-4 py-2 border-b border-slate-800/50 flex flex-wrap gap-2 items-center">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Tag size={11} />
                  متغیرها:
                </span>
                {msg.variables.map(v => (
                  <code key={v} className="text-xs bg-slate-700 text-purple-400 px-2 py-0.5 rounded-md font-mono">
                    {'{' + v + '}'}
                  </code>
                ))}
              </div>
            )}

            {/* Content */}
            <div className="p-4">
              {editing === msg.id ? (
                <textarea
                  value={editText}
                  onChange={e => setEditText(e.target.value)}
                  rows={8}
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-y custom-scrollbar font-mono leading-relaxed"
                  dir="auto"
                />
              ) : (
                <div className="bg-slate-800/50 rounded-xl p-4">
                  <pre className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed font-sans" dir="auto">
                    {msg.text}
                  </pre>
                </div>
              )}
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-slate-600">
                  آخرین بروزرسانی: {new Date(msg.updated_at).toLocaleDateString('fa-IR')}
                </span>
                {editing === msg.id && (
                  <span className="text-xs text-slate-500">
                    {editText.length} کاراکتر
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
