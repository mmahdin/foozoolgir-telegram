import { useEffect, useState } from "react";
import { Link2, Plus, Trash2, RefreshCw, Copy, Users as UsersIcon, X, Ban, Check } from "lucide-react";
import toast from "react-hot-toast";
import {
  fetchLinks,
  createLink,
  deleteLink,
  fetchLinkVisitors,
  blockLink,
  unblockLink,
  TgLink,
  TgUser,
} from "../api";

export default function LinksPage() {
  const [links, setLinks] = useState<TgLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formLabel, setFormLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  // Visitors modal
  const [visitorsData, setVisitorsData] = useState<{
    link_name: string;
    click_count: number;
    visitors: TgUser[];
  } | null>(null);
  const [loadingVisitors, setLoadingVisitors] = useState(false);

  // Block modal
  const [blockModal, setBlockModal] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchLinks();
      setLinks(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Error loading links");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    if (!formName.trim()) {
      toast.error("Please enter a link name");
      return;
    }
    setCreating(true);
    try {
      await createLink(formName.trim(), formLabel.trim());
      toast.success("Link created ✅");
      setFormName("");
      setFormLabel("");
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Error creating link");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (name: string) => {
    if (!confirm(`Are you sure you want to delete link "${name}"?`)) return;
    try {
      await deleteLink(name);
      toast.success("Link deleted");
      load();
    } catch {
      toast.error("Error deleting link");
    }
  };

  const handleBlock = async (name: string) => {
    if (!confirm(`Block link "${name}"? This will prevent future clicks.`)) return;
    try {
      await blockLink(name, blockReason);
      toast.success("Link blocked");
      setBlockModal(null);
      setBlockReason("");
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Error blocking link");
    }
  };

  const handleUnblock = async (name: string) => {
    try {
      await unblockLink(name);
      toast.success("Link unblocked");
      load();
    } catch {
      toast.error("Error unblocking link");
    }
  };

  const handleViewVisitors = async (name: string) => {
    setLoadingVisitors(true);
    setVisitorsData(null);
    try {
      const data = await fetchLinkVisitors(name);
      setVisitorsData(data);
    } catch {
      toast.error("Error loading visitors");
    } finally {
      setLoadingVisitors(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied!");
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return iso;
    }
  };

  const displayName = (user: TgUser) =>
    [user.first_name, user.last_name].filter(Boolean).join(" ") || `User ${user.id}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link2 size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-800">Links</h1>
          </div>
          <p className="text-slate-500 text-sm">
            Manage bot links — each link has a unique token for tracking visitors.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={load}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm shadow-sm"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Reload
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition text-sm shadow-sm"
          >
            <Plus size={15} />
            New Link
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <h3 className="font-semibold text-slate-700">Create New Link</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Link Name (English)</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., my_link"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Label (Display)</label>
              <input
                type="text"
                value={formLabel}
                onChange={(e) => setFormLabel(e.target.value)}
                placeholder="e.g., My Link"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              disabled={creating}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition text-sm disabled:opacity-50"
            >
              {creating ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
              Create
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-600 text-sm">
          ❌ {error}
        </div>
      )}

      {/* Info Box */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-800 text-sm">
        💡 How links work: When a private link is shared and clicked, the bot notifies both the link owner and the visitor. You can create links here, block spam links, and view visitor statistics.
      </div>

      {/* Links List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 h-32 animate-pulse" />
          ))}
        </div>
      ) : links.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
          <Link2 size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No links created yet</p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-3 text-blue-600 hover:text-blue-700 text-sm"
          >
            + Create your first link
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((link) => (
            <div
              key={link.name}
              className={`bg-white rounded-2xl border shadow-sm p-5 transition ${
                link.blocked
                  ? "border-red-200 bg-red-50/30"
                  : "border-slate-100"
              }`}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Link2 size={16} className="text-blue-500" />
                    <span className="font-semibold text-slate-800">{link.name}</span>
                    {link.label && link.label !== link.name && (
                      <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg">
                        {link.label}
                      </span>
                    )}
                    {link.blocked && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-lg flex items-center gap-1">
                        <Ban size={10} /> Blocked
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                    <span>📅 {formatDate(link.created_at)}</span>
                    <span>🖱️ {link.click_count} clicks</span>
                    <span>👥 {link.visitors?.length || 0} visitors</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                    <code className="text-xs text-blue-600 flex-1 truncate font-mono" dir="ltr">
                      {link.deep_link}
                    </code>
                    <button
                      onClick={() => copyToClipboard(link.deep_link)}
                      className="text-slate-400 hover:text-blue-600 transition"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleViewVisitors(link.name)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-xs"
                  >
                    <UsersIcon size={13} />
                    Visitors
                  </button>
                  {!link.blocked ? (
                    <button
                      onClick={() => setBlockModal(link.name)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition text-xs"
                    >
                      <Ban size={13} />
                      Block
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUnblock(link.name)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition text-xs"
                    >
                      <Check size={13} />
                      Unblock
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(link.name)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-xs"
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Visitors Modal */}
      {visitorsData && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setVisitorsData(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Visitors of "{visitorsData.link_name}"</h3>
              <button onClick={() => setVisitorsData(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-slate-500">Total clicks: {visitorsData.click_count}</p>
            {loadingVisitors ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : visitorsData.visitors.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No visitors yet</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {visitorsData.visitors.map((v) => (
                  <div key={v.id} className="flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold">
                      {(v.first_name || "?")[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">{displayName(v)}</p>
                      <p className="text-xs text-slate-400">{v.username ? `@${v.username}` : `ID: ${v.id}`}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Block Modal */}
      {blockModal && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setBlockModal(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Block Link "{blockModal}"</h3>
              <button onClick={() => setBlockModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Reason (optional)</label>
              <input
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="e.g., Spam link"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleBlock(blockModal)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 transition text-sm"
              >
                <Ban size={14} />
                Block
              </button>
              <button
                onClick={() => setBlockModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
