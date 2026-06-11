import { useEffect, useState } from "react";
import { FileText, RefreshCw, Save, RotateCcw, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { fetchBotMessages, updateBotMessage, resetBotMessage, addBotMessage, BotMessage } from "../api";

export default function BotMessagesPage() {
  const [messages, setMessages] = useState<BotMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [dirtyMap, setDirtyMap] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Add new message form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newText, setNewText] = useState("");
  const [newVars, setNewVars] = useState("");

  const load = async () => {
    setLoading(true);
    setDirtyMap({});
    try {
      const data = await fetchBotMessages();
      setMessages(data);
    } catch {
      toast.error("Error loading bot messages");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const isDirty = (key: string) => key in dirtyMap;

  const getText = (key: string, original: string) =>
    isDirty(key) ? dirtyMap[key] : original;

  const handleChange = (key: string, text: string) => {
    setDirtyMap((prev) => ({ ...prev, [key]: text }));
  };

  const handleSave = async (key: string) => {
    const text = dirtyMap[key];
    if (text === undefined) return;
    setSavingKey(key);
    try {
      await updateBotMessage(key, text);
      toast.success("Saved ✅");
      setDirtyMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      load();
    } catch {
      toast.error("Error saving");
    } finally {
      setSavingKey(null);
    }
  };

  const handleReset = async (key: string) => {
    if (!confirm("Reset to default text?")) return;
    setSavingKey(key);
    try {
      await resetBotMessage(key);
      toast.success("Reset to default");
      setDirtyMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      load();
    } catch {
      toast.error("Error resetting");
    } finally {
      setSavingKey(null);
    }
  };

  const handleAddMessage = async () => {
    if (!newKey.trim() || !newTitle.trim() || !newText.trim()) {
      toast.error("Key, title, and text are required");
      return;
    }
    const vars = newVars.split(",").map((v) => v.trim()).filter(Boolean);
    try {
      await addBotMessage(newKey.trim(), newTitle.trim(), newDesc.trim(), newText.trim(), vars);
      toast.success("New message template added ✅");
      setNewKey("");
      setNewTitle("");
      setNewDesc("");
      setNewText("");
      setNewVars("");
      setShowAddForm(false);
      load();
    } catch {
      toast.error("Error adding message");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FileText size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-800">Bot Messages</h1>
          </div>
          <p className="text-slate-500 text-sm">Manage bot response templates</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition text-sm shadow-sm"
          >
            <Plus size={15} />
            Add Template
          </button>
          <button
            onClick={load}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm shadow-sm"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Reload
          </button>
        </div>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-5 space-y-4">
          <h3 className="font-semibold text-slate-700">Add New Message Template</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Key (unique ID)</label>
              <input
                type="text"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="e.g., custom_welcome"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Custom Welcome"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Describe when this message is used"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Message Text (use {"{var}"} for variables)</label>
            <textarea
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-y font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Variables (comma-separated)</label>
            <input
              type="text"
              value={newVars}
              onChange={(e) => setNewVars(e.target.value)}
              placeholder="e.g., first_name, link, owner_name"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 font-mono"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAddMessage}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition text-sm"
            >
              <Plus size={14} />
              Add
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 h-40 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.key}
              className={`bg-white rounded-2xl border shadow-sm p-5 space-y-3 transition ${
                isDirty(msg.key) ? "border-amber-300" : "border-slate-100"
              }`}
            >
              {/* Title & Description */}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-slate-800">{msg.title}</h3>
                  {isDirty(msg.key) && (
                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-lg">
                      Modified
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500">{msg.description}</p>
                {msg.variables.length > 0 && (
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {msg.variables.map((v) => (
                      <span
                        key={v}
                        className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-lg font-mono"
                      >
                        {"{"}{v}{"}"}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Textarea */}
              <textarea
                value={getText(msg.key, msg.text)}
                onChange={(e) => handleChange(msg.key, e.target.value)}
                rows={3}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-y font-mono"
                dir="auto"
              />

              {/* Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSave(msg.key)}
                  disabled={!isDirty(msg.key) || savingKey === msg.key}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition text-sm disabled:opacity-50"
                >
                  {savingKey === msg.key ? (
                    <RefreshCw size={13} className="animate-spin" />
                  ) : (
                    <Save size={13} />
                  )}
                  Save
                </button>
                <button
                  onClick={() => handleReset(msg.key)}
                  disabled={savingKey === msg.key}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition text-sm disabled:opacity-50"
                >
                  <RotateCcw size={13} />
                  Reset
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
