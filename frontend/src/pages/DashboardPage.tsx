import { useEffect, useState } from "react";
import { Users, Link2, MessageSquare, MousePointerClick, Send, RefreshCw, Ban } from "lucide-react";
import { fetchStats, Stats } from "../api";

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchStats();
      setStats(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Error loading dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const cards = stats
    ? [
        {
          icon: <Users size={22} className="text-blue-600" />,
          value: stats.total_users,
          label: "Users",
          color: "bg-blue-50",
        },
        {
          icon: <Link2 size={22} className="text-violet-600" />,
          value: stats.total_links,
          label: "Links",
          color: "bg-violet-50",
        },
        {
          icon: <MessageSquare size={22} className="text-emerald-600" />,
          value: stats.total_messages,
          label: "Messages",
          color: "bg-emerald-50",
        },
        {
          icon: <MousePointerClick size={22} className="text-amber-600" />,
          value: stats.total_clicks,
          label: "Clicks",
          color: "bg-amber-50",
        },
        {
          icon: <Send size={22} className="text-rose-600" />,
          value: stats.total_sent_messages,
          label: "Sent Messages",
          color: "bg-rose-50",
        },
        {
          icon: <Ban size={22} className="text-red-600" />,
          value: "—",
          label: "Blocked Links",
          color: "bg-red-50",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-slate-500 text-sm">Bot overview &amp; statistics</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm shadow-sm"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Reload
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-600 text-sm">
          ❌ {error} — Make sure the server is running on port 8000.
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
        {loading
          ? [1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 h-28 animate-pulse"
              />
            ))
          : cards.map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4"
              >
                <div className={`w-12 h-12 rounded-xl ${card.color} flex items-center justify-center`}>
                  {card.icon}
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-800">
                    {card.value}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{card.label}</div>
                </div>
              </div>
            ))}
      </div>

      {/* Bot Status */}
      {stats && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            🤖 Bot Status
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Username</span>
              <span className="text-slate-800 font-mono bg-slate-50 px-3 py-1 rounded-lg">
                @{stats.bot_username || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Token</span>
              <span className="text-slate-800">
                {stats.bot_token_set ? "✅ Set" : "❌ Not set"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Quick Guide */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h2 className="font-semibold text-slate-700 mb-4">🚀 Quick Guide</h2>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">1</span>
            <p className="text-sm text-slate-600">
              Users can send <code className="bg-slate-100 px-1 rounded text-xs">/getlink</code> to get their private tracking link.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">2</span>
            <p className="text-sm text-slate-600">
              When someone clicks a private link, the bot notifies both the visitor and the link owner.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">3</span>
            <p className="text-sm text-slate-600">
              Use the "Links" page to create and manage public links, and block malicious ones.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">4</span>
            <p className="text-sm text-slate-600">
              Use the "Users" page to chat with users, send text/photo messages, and delete messages — just like Telegram.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">5</span>
            <p className="text-sm text-slate-600">
              Customize all bot response texts from the "Bot Texts" page, and set per-user overrides in "Special Msgs".
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
