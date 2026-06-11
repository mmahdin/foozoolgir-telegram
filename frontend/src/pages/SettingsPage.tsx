import { useEffect, useState } from "react";
import { Settings, Save, RefreshCw, Eye, EyeOff, Info, Wifi, WifiOff } from "lucide-react";
import toast from "react-hot-toast";
import { fetchSettings, updateSettings, setWebhook, deleteWebhook } from "../api";

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [settingWebhook, setSettingWebhook] = useState(false);
  const [usingPolling, setUsingPolling] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchSettings();
      setSettings(data);
    } catch {
      // Settings might not be available
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings(settings);
      toast.success("Settings saved ✅");
    } catch {
      toast.error("Error saving settings");
    } finally {
      setSaving(false);
    }
  };

  const handleSetWebhook = async () => {
    if (!webhookUrl.trim()) {
      toast.error("Enter a webhook URL");
      return;
    }
    setSettingWebhook(true);
    try {
      await setWebhook(webhookUrl.trim());
      toast.success("Webhook set successfully ✅");
      setUsingPolling(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Error setting webhook");
    } finally {
      setSettingWebhook(false);
    }
  };

  const handleDeleteWebhook = async () => {
    try {
      await deleteWebhook();
      toast.success("Webhook deleted, using polling ✅");
      setUsingPolling(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Error deleting webhook");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 h-24 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Settings size={22} className="text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        </div>
        <p className="text-slate-500 text-sm">Bot configuration &amp; preferences</p>
      </div>

      {/* Connection Mode */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <h2 className="font-semibold text-slate-700">Connection Mode</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setUsingPolling(true)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition ${
              usingPolling
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {usingPolling ? <Wifi size={14} /> : <WifiOff size={14} />}
            {usingPolling ? "Polling" : "Webhook"}
          </button>
          <button
            onClick={() => setUsingPolling(false)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition ${
              !usingPolling
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {!usingPolling ? <Wifi size={14} /> : <WifiOff size={14} />}
            Webhook
          </button>
        </div>
      </div>

      {/* Bot Token */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <h2 className="font-semibold text-slate-700">Bot Token</h2>
        <div className="relative">
          <input
            type={showToken ? "text" : "password"}
            value={settings.bot_token || ""}
            onChange={(e) => setSettings((s) => ({ ...s, bot_token: e.target.value }))}
            placeholder="Enter your Telegram Bot Token here"
            className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 font-mono"
          />
          <button
            onClick={() => setShowToken(!showToken)}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
          >
            {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <p className="text-xs text-slate-400">Get your token from @BotFather on Telegram</p>
      </div>

      {/* Bot Username */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <h2 className="font-semibold text-slate-700">Bot Username</h2>
        <input
          type="text"
          value={settings.bot_username || ""}
          onChange={(e) => setSettings((s) => ({ ...s, bot_username: e.target.value }))}
          placeholder="e.g., my_bot"
          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <p className="text-xs text-slate-400">Bot username is used for generating deep links</p>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition text-sm shadow-sm disabled:opacity-50"
      >
        {saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
        Save Settings
      </button>

      {/* Webhook Settings */}
      {!usingPolling && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-slate-700">Webhook Settings</h2>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex gap-2">
            <Info size={15} className="text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700">
              Enter your public server URL to receive updates via webhook instead of polling.
              Requires HTTPS.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-server.com/webhook"
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              onClick={handleSetWebhook}
              disabled={settingWebhook || !webhookUrl.trim()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition text-sm disabled:opacity-50"
            >
              {settingWebhook ? <RefreshCw size={14} className="animate-spin" /> : null}
              Set
            </button>
            <button
              onClick={handleDeleteWebhook}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition text-sm"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Raw Settings */}
      {Object.keys(settings).length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h2 className="font-semibold text-slate-700 mb-3">Other Settings</h2>
          <div className="space-y-3">
            {Object.entries(settings)
              .filter(([key]) => !["bot_token", "bot_username"].includes(key))
              .map(([key, value]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-slate-500 mb-1 font-mono">{key}</label>
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
