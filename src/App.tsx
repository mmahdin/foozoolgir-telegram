import { useState } from 'react';
import Sidebar, { Page } from './components/Sidebar';
import Dashboard from './components/Dashboard';
import UsersPage from './components/UsersPage';
import LinksPage from './components/LinksPage';
import DetectionsPage from './components/DetectionsPage';
import ChatPage from './components/ChatPage';
import BotMessagesPage from './components/BotMessagesPage';
import BotSettingsPage from './components/BotSettingsPage';
import LogsPage from './components/LogsPage';
import { Menu } from 'lucide-react';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [chatUserId, setChatUserId] = useState<number | undefined>(undefined);

  const handleNavigate = (page: Page) => {
    setCurrentPage(page);
  };

  const handleChatWithUser = (userId: number) => {
    setChatUserId(userId);
    setCurrentPage('chat');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />;
      case 'users':
        return <UsersPage onChat={handleChatWithUser} />;
      case 'links':
        return <LinksPage />;
      case 'detections':
        return <DetectionsPage />;
      case 'chat':
        return <ChatPage initialUserId={chatUserId} />;
      case 'messages':
        return <BotMessagesPage />;
      case 'bot-settings':
        return <BotSettingsPage />;
      case 'logs':
        return <LogsPage />;
      default:
        return <Dashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden animated-bg">
      {/* Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        botRunning={true}
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800" style={{ background: 'rgba(15, 23, 42, 0.95)' }}>
          <div className="flex items-center gap-3">
            {collapsed && (
              <button
                onClick={() => setCollapsed(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <Menu size={20} />
              </button>
            )}
            <div>
              <h2 className="text-sm font-semibold text-white">
                {currentPage === 'dashboard' && '📊 داشبورد'}
                {currentPage === 'users' && '👥 مدیریت کاربران'}
                {currentPage === 'links' && '🔗 مدیریت لینک‌ها'}
                {currentPage === 'detections' && '👀 فضول‌گیری‌ها'}
                {currentPage === 'chat' && '💬 چت با کاربران'}
                {currentPage === 'messages' && '📝 پیام‌های ربات'}
                {currentPage === 'bot-settings' && '⚙️ تنظیمات ربات'}
                {currentPage === 'logs' && '📋 لاگ‌های ربات'}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot" />
              <span className="hidden sm:block">@foozoolgir_bot</span>
            </div>
            <div className="w-px h-4 bg-slate-700" />
            <div className="text-xs text-slate-500">
              {new Date().toLocaleDateString('fa-IR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-hidden">
          {renderPage()}
        </div>
      </div>
    </div>
  );
}
