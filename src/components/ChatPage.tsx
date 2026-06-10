import { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Image, FileText, Search, CheckCheck, Paperclip } from 'lucide-react';
import { mockUsers, mockMessages } from '../store/mockData';
import { User, Message } from '../types';
import { cn } from '../utils/cn';

const getAvatar = (user: User) => {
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

export default function ChatPage({ initialUserId }: { initialUserId?: number }) {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(initialUserId || null);
  const [messages, setMessages] = useState<Record<number, Message[]>>(mockMessages);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedUser = mockUsers.find(u => u.id === selectedUserId);
  const userMessages = selectedUserId ? (messages[selectedUserId] || []) : [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedUserId, userMessages.length]);

  useEffect(() => {
    if (initialUserId) setSelectedUserId(initialUserId);
  }, [initialUserId]);

  const sendMessage = () => {
    if (!text.trim() || !selectedUserId) return;
    const newMsg: Message = {
      id: Date.now(),
      telegram_message_id: Date.now(),
      user_id: selectedUserId,
      user_telegram_id: selectedUser?.telegram_id || 0,
      user_name: selectedUser ? `${selectedUser.first_name} ${selectedUser.last_name || ''}` : '',
      direction: 'out',
      message_type: 'text',
      text: text.trim(),
      file_id: null,
      file_url: null,
      caption: null,
      sent_at: new Date().toISOString(),
      is_deleted: false,
    };
    setMessages(prev => ({
      ...prev,
      [selectedUserId]: [...(prev[selectedUserId] || []), newMsg],
    }));
    setText('');
  };

  const deleteMessage = (userId: number, msgId: number) => {
    setMessages(prev => ({
      ...prev,
      [userId]: (prev[userId] || []).map(m => m.id === msgId ? { ...m, is_deleted: true } : m),
    }));
    setDeletingId(null);
  };

  const filteredUsers = mockUsers.filter(u =>
    u.first_name.toLowerCase().includes(search.toLowerCase()) ||
    (u.last_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.username || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-full fade-in" style={{ background: '#0f172a' }}>
      {/* Users List */}
      <div className="w-72 border-l border-slate-800 flex flex-col" style={{ background: '#1e293b' }}>
        <div className="p-4 border-b border-slate-800">
          <h2 className="font-bold text-white mb-3 text-sm">چت با کاربران</h2>
          <div className="relative">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="جستجو..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none pr-8"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {filteredUsers.map(user => {
            const lastMsg = (messages[user.id] || []).slice(-1)[0];
            const isSelected = selectedUserId === user.id;
            return (
              <div
                key={user.id}
                onClick={() => setSelectedUserId(user.id)}
                className={cn(
                  'flex items-center gap-3 p-3.5 cursor-pointer transition-all border-b border-slate-700/30',
                  isSelected ? 'bg-blue-600/15 border-r-2 border-r-blue-500' : 'hover:bg-slate-700/30'
                )}
              >
                <div className="relative flex-shrink-0">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatar(user)} flex items-center justify-center text-white font-bold text-sm`}>
                    {user.first_name.charAt(0)}
                  </div>
                  {!user.is_blocked && (
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full border border-slate-800" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white truncate">
                      {user.first_name} {user.last_name}
                    </span>
                    {lastMsg && (
                      <span className="text-xs text-slate-500 flex-shrink-0">
                        {new Date(lastMsg.sent_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">
                    {lastMsg?.is_deleted
                      ? '🗑️ پیام حذف شد'
                      : lastMsg?.text
                        ? (lastMsg.direction === 'out' ? '✉️ ' : '') + lastMsg.text
                        : lastMsg?.message_type === 'photo' ? '📷 عکس'
                        : lastMsg?.message_type === 'video' ? '🎥 ویدئو'
                        : 'پیامی وجود ندارد'
                    }
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chat Area */}
      {selectedUser ? (
        <div className="flex-1 flex flex-col">
          {/* Chat Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-800" style={{ background: '#1e293b' }}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatar(selectedUser)} flex items-center justify-center text-white font-bold`}>
                {selectedUser.first_name.charAt(0)}
              </div>
              <div>
                <div className="font-bold text-white text-sm">{selectedUser.first_name} {selectedUser.last_name}</div>
                <div className="text-xs text-slate-400">
                  {selectedUser.username ? `@${selectedUser.username}` : `ID: ${selectedUser.telegram_id}`}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <span className="text-xs bg-slate-700 px-2 py-1 rounded-lg">
                {selectedUser.telegram_id}
              </span>
              {selectedUser.is_blocked && (
                <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded-lg">
                  مسدود
                </span>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3" style={{ background: '#0f172a' }}>
            {userMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <div className="text-4xl mb-3">💬</div>
                <p className="text-sm">هنوز پیامی وجود ندارد</p>
              </div>
            )}
            {userMessages.map(msg => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onDelete={() => setDeletingId(msg.id)}
                isDeleting={deletingId === msg.id}
                onConfirmDelete={() => deleteMessage(selectedUserId!, msg.id)}
                onCancelDelete={() => setDeletingId(null)}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-slate-800" style={{ background: '#1e293b' }}>
            <div className="flex items-end gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors flex-shrink-0"
              >
                <Paperclip size={18} />
              </button>
              <div className="flex-1 relative">
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="پیام بنویس..."
                  rows={1}
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none custom-scrollbar"
                  style={{ maxHeight: '120px', overflowY: 'auto' }}
                />
              </div>
              <button
                onClick={sendMessage}
                disabled={!text.trim()}
                className={cn(
                  'p-2.5 rounded-xl flex-shrink-0 transition-all',
                  text.trim()
                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                    : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                )}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-500" style={{ background: '#0f172a' }}>
          <div className="text-6xl mb-4">🕵️</div>
          <p className="text-lg font-medium text-slate-400">یک کاربر انتخاب کن</p>
          <p className="text-sm mt-1">برای چت کردن یک کاربر از لیست انتخاب کن</p>
        </div>
      )}
    </div>
  );
}

function MessageBubble({
  message, onDelete, isDeleting, onConfirmDelete, onCancelDelete
}: {
  message: Message;
  onDelete: () => void;
  isDeleting: boolean;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const isOut = message.direction === 'out';

  if (message.is_deleted) {
    return (
      <div className={cn('flex', isOut ? 'justify-start' : 'justify-end')}>
        <div className="text-xs text-slate-500 italic px-3 py-2 bg-slate-800/50 rounded-xl">
          🗑️ این پیام حذف شد
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex group', isOut ? 'justify-start' : 'justify-end')}>
      <div className="relative max-w-sm">
        {isDeleting ? (
          <div className="bg-red-900/30 border border-red-500/30 rounded-2xl p-3 flex items-center gap-3">
            <span className="text-xs text-red-300">حذف شود؟</span>
            <button onClick={onConfirmDelete} className="text-xs bg-red-600 hover:bg-red-500 text-white px-2.5 py-1 rounded-lg transition-colors">
              بله
            </button>
            <button onClick={onCancelDelete} className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-2.5 py-1 rounded-lg transition-colors">
              خیر
            </button>
          </div>
        ) : (
          <div className={cn(
            'px-4 py-2.5 rounded-2xl',
            isOut ? 'chat-bubble-in' : 'chat-bubble-out'
          )}>
            {message.message_type === 'photo' && (
              <div className="mb-2 rounded-xl overflow-hidden bg-slate-700 w-48 h-32 flex items-center justify-center">
                <Image size={24} className="text-slate-400" />
              </div>
            )}
            {message.message_type === 'document' && (
              <div className="mb-2 flex items-center gap-2 bg-slate-700 rounded-xl p-2.5">
                <FileText size={18} className="text-blue-400 flex-shrink-0" />
                <span className="text-xs text-slate-300 truncate">فایل ضمیمه</span>
              </div>
            )}
            {message.text && (
              <p className="text-sm text-white leading-relaxed whitespace-pre-wrap">{message.text}</p>
            )}
            <div className={cn(
              'flex items-center gap-1 mt-1.5',
              isOut ? 'justify-start' : 'justify-end'
            )}>
              <span className={cn('text-xs', isOut ? 'text-slate-500' : 'text-white/60')}>
                {new Date(message.sent_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              {!isOut && <CheckCheck size={12} className="text-white/60" />}
            </div>
          </div>
        )}

        {/* Delete button */}
        {!isDeleting && (
          <button
            onClick={onDelete}
            className={cn(
              'absolute -top-2 transition-all opacity-0 group-hover:opacity-100',
              isOut ? 'left-full ml-1' : 'right-full mr-1'
            )}
          >
            <div className="p-1 bg-red-500/80 hover:bg-red-500 text-white rounded-lg transition-colors">
              <Trash2 size={11} />
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
