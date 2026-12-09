import React from 'react';
import { ArrowRight, Bell, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoBadge, EmptyState } from '../components/UiPrimitives';

export const NotificationsPage: React.FC = () => {
  const { store, user, isAuthorizedResponder, markNotificationRead, navigate } = useApp();

  const visible = store.notifications.filter(
    (n) =>
      n.userId === 'ALL' ||
      n.userId === user?.uid ||
      (n.userId === 'RESPONDERS' && isAuthorizedResponder)
  );

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Notifications & Case Alerts</h1>
        <p className="text-sm text-slate-500">
          Updates on potential matches, status changes, and emergency advisories. Sensitive data is never previewed.
        </p>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="You will be alerted here when matches, verifications, or emergency advisories occur."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`command-card p-4 flex flex-wrap items-start justify-between gap-3 ${
                !n.read ? 'bg-orange-50/40 border-orange-200' : ''
              }`}
            >
              <div className="space-y-1 max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Bell className={`h-4 w-4 ${!n.read ? 'text-orange-600' : 'text-slate-400'}`} />
                  <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                  {!n.read && <span className="text-xs font-bold text-orange-700">· Unread</span>}
                  <DemoBadge isDemo={n.isDemo} />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {n.caseId ? `${n.caseId} · ` : ''}
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="btn-secondary !py-1.5 !px-3 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    navigate(n.route);
                  }}
                  className="btn-primary !py-1.5 !px-3 text-xs"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
