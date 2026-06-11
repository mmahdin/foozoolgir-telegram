import { useEffect, useState } from "react";
import { Ban, RefreshCw, Search, Eye, X } from "lucide-react";
import toast from "react-hot-toast";
import { fetchBlockedLinks, unblockLink, fetchLinks, TgLink } from "../api";

export default function BlockedLinksPage() {
  const [blockedLinks, setBlockedLinks] = useState<any[]>([]);
  const [allLinks, setAllLinks] = useState<TgLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [blocked, links] = await Promise.all([
        fetchBlockedLinks(),
        fetchLinks(),
      ]);
      setBlockedLinks(blocked);
      setAllLinks(links);
    } catch {
      toast.error("Error loading data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUnblock = async (name: string) => {
    try {
      await unblockLink(name);
      toast.success("Link unblocked ✅");
      load();
    } catch {
      toast.error("Error unblocking link");
    }
  };

  const filtered = blockedLinks.filter(
    (link) =>
      link.name.toLowerCase().includes(search.toLowerCase()) ||
      (link.reason && link.reason.toLowerCase().includes(search.toLowerCase()))
  );

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Ban size={22} className="text-red-600" />
            <h1 className="text-2xl font-bold text-slate-800">Blocked Links</h1>
          </div>
          <p className="text-slate-500 text-sm">
            Manage blocked links and view block history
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

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search blocked links..."
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* Blocked Links List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 h-28 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
          <Ban size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No blocked links found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((link, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-red-200 shadow-sm p-5"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Ban size={16} className="text-red-500" />
                    <span className="font-semibold text-slate-800">{link.name}</span>
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-lg">
                      Blocked
                    </span>
                  </div>
                  {link.reason && (
                    <p className="text-sm text-slate-500 mt-1">Reason: {link.reason}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">Blocked at: {formatDate(link.blocked_at)}</p>
                </div>
                <button
                  onClick={() => handleUnblock(link.name)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition text-xs"
                >
                  <Eye size={13} />
                  Unblock
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
