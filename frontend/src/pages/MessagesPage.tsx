import { useEffect, useState } from "react";
import { MessageSquare, RefreshCw, User } from "lucide-react";
import { fetchUsers, fetchUserMessages, TgUser, TgMessage, getUserPhotoUrl } from "../api";

export default function MessagesPage() {
  const [allMessages, setAllMessages] = useState<(TgMessage & { user?: TgUser })[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const usersData = await fetchUsers();
      const msgs: (TgMessage & { user?: TgUser })[] = [];
      for (const user of usersData.slice(0, 20)) {
        try {
          const data = await fetchUserMessages(user.id);
          (data.messages || []).forEach((m: TgMessage) => {
            msgs.push({ ...m, user });
          });
        } catch {
          // skip
        }
      }
      msgs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setAllMessages(msgs.slice(0, 100));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const displayName = (user: TgUser) =>
    [user.first_name, user.last_name].filter(Boolean).join(" ") || `User ${user.id}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-800">Messages</h1>
          </div>
          <p className="text-slate-500 text-sm">
            Latest messages from all users (showing up to 100)
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm shadow-sm"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Reload
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-4 h-20 animate-pulse" />
          ))}
        </div>
      ) : allMessages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
          <MessageSquare size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No messages found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {allMessages.map((msg, idx) => (
            <div
              key={`${msg.message_id}-${idx}`}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-start gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden relative">
                {msg.user ? (
                  <>
                    <img
                      src={getUserPhotoUrl(msg.user.id)}
                      alt=""
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                    {(msg.user.first_name || "?")[0]}
                  </>
                ) : (
                  <User size={16} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-medium text-slate-800 text-sm">
                    {msg.user ? displayName(msg.user) : `User ${msg.user_id}`}
                  </span>
                  <span className="text-xs text-slate-400 flex-shrink-0">{formatDate(msg.date)}</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap line-clamp-3">
                  {msg.text || `[${msg.type || "media"}]`}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
