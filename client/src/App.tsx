import React, { useEffect, useState } from 'react';
import {
  Globe,
  Landmark,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Store,
  X,
} from 'lucide-react';
import { apiGet } from './lib/api';
import { TRANSLATIONS } from './lib/i18n';
import type { Language } from './types';
import { DashboardView, type DashboardData } from './components/DashboardView';
import { DukaanDostView } from './components/DukaanDostView';
import { JanSahayakView } from './components/JanSahayakView';
import { AgentChatView } from './components/AgentChatView';

type Tab = 'dashboard' | 'dukaandost' | 'jansahayak' | 'agent';

export function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [health, setHealth] = useState<{
    storage: string;
    gemini: { configured: boolean; model: string };
  } | null>(null);

  const t = TRANSLATIONS[language];

  const loadDashboard = async () => {
    try {
      const [d, h] = await Promise.all([
        apiGet<DashboardData>('/api/dashboard'),
        apiGet<{ storage: string; gemini: { configured: boolean; model: string } }>('/api/health'),
      ]);
      setDashboard(d);
      setHealth(h);
    } catch {
      // Handled gracefully in UI
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const navItems: Array<{ id: Tab; label: string; icon: React.ElementType }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'dukaandost', label: t.navDukaanDost, icon: Store },
    { id: 'jansahayak', label: t.navJanSahayak, icon: Landmark },
    { id: 'agent', label: t.navAgent, icon: MessageSquareText },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 bg-navy-950 text-white flex-col shrink-0">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-saffron-500 flex items-center justify-center font-extrabold text-white text-lg">
              D
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight">{t.appName}</h1>
              <p className="text-[11px] text-slate-400">{t.tagline}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-saffron-500 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* System Status */}
        <div className="p-4 border-t border-white/10 space-y-2 text-xs text-slate-400">
          <div className="flex items-center justify-between">
            <span>Storage</span>
            <span className={health?.storage === 'firestore' ? 'text-emerald-400' : 'text-amber-400'}>
              {health?.storage === 'firestore' ? 'Firestore' : 'Demo Mode'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Gemini AI</span>
            <span className={health?.gemini.configured ? 'text-emerald-400' : 'text-amber-400'}>
              {health?.gemini.configured ? 'Connected' : 'Key Needed'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-slate-100 text-navy-900"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h2 className="font-bold text-navy-900 text-base sm:text-lg">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              {dashboard?.shop && (
                <p className="text-xs text-slate-500 truncate max-w-[220px] sm:max-w-none">
                  {dashboard.shop.name} • {dashboard.shop.city}, {dashboard.shop.state}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              aria-label="Language"
              className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-saffron-500"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-navy-950 text-white p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    activeTab === item.id ? 'bg-saffron-500 text-white' : 'text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Demo Banner */}
        {dashboard?.mode === 'demo' && (
          <div className="bg-saffron-50 border-b border-saffron-200 px-4 sm:px-6 py-2 text-xs text-saffron-900 font-medium">
            {t.demoBanner}
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView data={dashboard} language={language} onNavigate={setActiveTab} />
          )}
          {activeTab === 'dukaandost' && (
            <DukaanDostView language={language} onDataChanged={loadDashboard} />
          )}
          {activeTab === 'jansahayak' && <JanSahayakView language={language} />}
          {activeTab === 'agent' && (
            <AgentChatView language={language} onDataChanged={loadDashboard} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
