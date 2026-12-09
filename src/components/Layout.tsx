import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Bell,
  Car,
  Globe,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserCircle,
  Users,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import type { Language } from '../types';
import { HelpChatbot } from './HelpChatbot';
import { ResqnetLogo } from './Logo';
import { ConfirmModal } from './UiPrimitives';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    user,
    language,
    setLanguage,
    isDemoSession,
    isAuthorizedResponder,
    isAdmin,
    store,
    toasts,
    confirmState,
    closeConfirm,
    logout
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = store.notifications.filter(
    (n) =>
      !n.read &&
      (n.userId === 'ALL' || n.userId === user?.uid || (n.userId === 'RESPONDERS' && isAuthorizedResponder))
  ).length;

  const navItems = [
    { path: '/dashboard', label: t(language, 'dashboard'), icon: LayoutDashboard },
    { path: '/missing', label: t(language, 'missingPeople'), icon: Users },
    { path: '/found', label: t(language, 'foundPeople'), icon: UserCheck },
    { path: '/assets', label: t(language, 'lostFoundAssets'), icon: Car },
    { path: '/search', label: t(language, 'unifiedSearch'), icon: Search },
    { path: '/matching', label: t(language, 'matchingEngine'), icon: Sparkles },
    { path: '/disasters', label: t(language, 'disasters'), icon: AlertOctagon },
    { path: '/volunteers', label: t(language, 'volunteers'), icon: Activity },
    ...(isAuthorizedResponder
      ? [{ path: '/restricted-recovery', label: t(language, 'restrictedRecovery'), icon: Lock }]
      : []),
    ...(isAdmin ? [{ path: '/admin', label: t(language, 'adminPanel'), icon: ShieldCheck }] : []),
    { path: '/notifications', label: t(language, 'notifications'), icon: Bell, badge: unreadCount },
    { path: '/profile', label: t(language, 'profile'), icon: UserCircle },
    { path: '/settings', label: t(language, 'settings'), icon: Settings },
    { path: '/about', label: t(language, 'about'), icon: Info }
  ];

  const pathname = route.split('?')[0] || '/';

  if (pathname === '/' || pathname === '/login' || pathname === '/register') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        {isDemoSession && (
          <div className="bg-amber-300 text-navy-950 px-4 py-1 text-center text-xs font-semibold">
            {t(language, 'demoBanner')}
          </div>
        )}
        <header className="bg-navy-900 text-white border-b border-navy-800 sticky top-0 z-30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <button type="button" onClick={() => navigate('/')} className="text-left whitespace-nowrap shrink-0">
              <ResqnetLogo />
            </button>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
              <button type="button" onClick={() => navigate('/dashboard')} className="hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                Command
              </button>
              <button type="button" onClick={() => navigate('/search')} className="hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                Search Registry
              </button>
              <button type="button" onClick={() => navigate('/disasters')} className="hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                Disasters
              </button>
              <button type="button" onClick={() => navigate('/about')} className="hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                About
              </button>
            </nav>
            <div className="shrink-0">
              {user ? (
                <button type="button" onClick={() => navigate('/dashboard')} className="btn-primary">
                  Open Command
                </button>
              ) : (
                <button type="button" onClick={() => navigate('/login')} className="btn-primary">
                  {t(language, 'signIn')}
                </button>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="bg-navy-950 text-slate-400 border-t border-navy-800 py-8 px-4">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-4">
              <ResqnetLogo />
              <span>Every Missing Person Deserves to Be Found.</span>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 text-slate-300">
                <Globe className="h-3.5 w-3.5" />
                <select
                  aria-label="Language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="rounded bg-navy-900 border border-navy-700 px-2 py-1 text-xs text-white"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </label>
              <button type="button" onClick={() => navigate('/about')} className="hover:text-white">
                About SUNLIGHT
              </button>
            </div>
          </div>
        </footer>
        <HelpChatbot />
        <ToastStack toasts={toasts} />
        <ConfirmModal {...confirmState} onCancel={closeConfirm} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-navy-900 text-slate-200 border-r border-navy-800 shrink-0">
        <div className="p-4 border-b border-navy-800">
          <button type="button" onClick={() => navigate('/')}>
            <ResqnetLogo />
          </button>
        </div>
        <div className="p-3">
          <button
            type="button"
            onClick={() => navigate('/report-missing')}
            className="w-full btn-primary justify-center !py-2.5 text-xs"
          >
            + {t(language, 'emergencyReport')}
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition whitespace-nowrap ${
                  active ? 'bg-orange-600 text-white' : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="text-xs font-bold tabular-nums text-orange-300">{item.badge}</span>
                ) : null}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-navy-800 text-xs">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="truncate">
                <p className="font-semibold text-white truncate">{user.name}</p>
                <p className="text-[11px] text-orange-400 font-semibold capitalize">
                  {user.role} {user.verified ? '· Verified' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white"
                title={t(language, 'signOut')}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => navigate('/login')} className="w-full btn-primary text-xs">
              {t(language, 'signIn')} / Demo Accounts
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {isDemoSession && (
          <div className="bg-amber-300 text-navy-950 px-4 py-1 text-center text-[11px] font-semibold">
            {t(language, 'demoBanner')}
          </div>
        )}
        <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between sticky top-0 z-20 gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <ResqnetLogo compact light={false} />
            </div>
            <span className="hidden sm:inline text-xs font-medium text-slate-500 truncate">
              {t(language, 'tagline')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1">
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="en">EN</option>
                <option value="te">తెలుగు</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 text-[10px] font-bold text-red-600 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/report-found')}
              className="hidden sm:inline-flex btn-secondary !py-1.5 !px-3 text-xs"
            >
              + {t(language, 'reportFound')}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-950/70" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 bg-navy-900 text-white p-4 flex flex-col z-10 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-navy-800">
              <ResqnetLogo />
              <button type="button" onClick={() => setMobileOpen(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 space-y-1 flex-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      pathname === item.path ? 'bg-orange-600 text-white' : 'text-slate-300 hover:bg-navy-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5 h-14">
        {[
          { path: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { path: '/missing', label: 'Missing', icon: Users },
          { path: '/report-missing', label: 'Report', icon: AlertOctagon },
          { path: '/search', label: 'Search', icon: Search },
          { path: '/matching', label: 'Matches', icon: Sparkles }
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center justify-center text-[11px] font-semibold ${
                active ? 'text-orange-600' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <HelpChatbot />
      <ToastStack toasts={toasts} />
      <ConfirmModal {...confirmState} onCancel={closeConfirm} />
    </div>
  );
};

const ToastStack: React.FC<{ toasts: { id: string; title: string; type: string }[] }> = ({ toasts }) => (
  <div className="fixed top-18 right-4 z-50 space-y-2 max-w-sm">
    {toasts.map((toast) => (
      <div
        key={toast.id}
        className={`rounded-lg px-4 py-3 text-sm font-semibold shadow-lg text-white ${
          toast.type === 'error'
            ? 'bg-red-600'
            : toast.type === 'success'
            ? 'bg-emerald-600'
            : toast.type === 'warning'
            ? 'bg-orange-600'
            : 'bg-navy-900'
        }`}
      >
        {toast.title}
      </div>
    ))}
  </div>
);
