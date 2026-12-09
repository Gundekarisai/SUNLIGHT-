import React, { useState } from 'react';
import { Lock, Megaphone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';
import { StatusBadge } from '../components/UiPrimitives';

export const AdminDashboardPage: React.FC = () => {
  const { store, isAdmin, verifyResponder, sendEmergencyBroadcast, navigate } = useApp();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto command-card p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-red-600" />
        <h1 className="mt-3 text-xl font-extrabold text-slate-900">Administrator Access Required</h1>
        <p className="mt-2 text-sm text-slate-600">
          Responder verification, role elevation, emergency broadcasts, and audit logs are restricted to Administrators.
        </p>
        <button type="button" onClick={() => navigate('/login')} className="mt-4 btn-primary">
          Switch / Sign In as Admin
        </button>
      </div>
    );
  }

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendEmergencyBroadcast(title, message);
    setTitle('');
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Administrator Governance Console</h1>
        <p className="text-sm text-slate-500">
          Verify responder credentials, manage role permissions, broadcast advisories, and inspect restricted audit logs.
        </p>
      </div>

      {/* Responder Verification Table */}
      <div className="command-card p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-orange-600" />
          Account Role & Verification Control
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2 pr-4">User</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {store.users.map((u) => (
                <tr key={u.uid} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4">
                    <p className="font-bold text-slate-900">{u.name}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 pr-4">
                    <select
                      aria-label={`Role for ${u.name}`}
                      value={u.role}
                      onChange={(e) => verifyResponder(u.uid, e.target.value as UserRole, u.verified)}
                      className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold"
                    >
                      <option value="public">public</option>
                      <option value="volunteer">volunteer</option>
                      <option value="responder">responder</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={u.verified ? 'Verified' : 'Unverified'} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => verifyResponder(u.uid, u.role, !u.verified)}
                      className="btn-secondary !py-1 !px-2.5 text-xs"
                    >
                      {u.verified ? 'Revoke Verification' : 'Verify Account'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Emergency Broadcast */}
      <form onSubmit={handleBroadcast} className="command-card p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-red-600" />
          Send Emergency Broadcast Alert
        </h2>
        <input
          required
          placeholder="Alert Headline (e.g. Shelter B Capacity & Medical Update)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input-field"
        />
        <textarea
          required
          rows={2}
          placeholder="Official instructions for citizens and field teams..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="input-field"
        />
        <button type="submit" className="btn-primary">
          Broadcast Emergency Update
        </button>
      </form>

      {/* Audit Logs */}
      <div className="command-card p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Restricted Access & Governance Audit Logs</h2>
        <div className="divide-y divide-slate-100 text-xs">
          {store.auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono font-bold text-navy-900">{log.action}</span>
                <span className="text-slate-500 ml-2">Target: {log.targetId}</span>
              </div>
              <span className="text-slate-500 font-mono tabular-nums">
                {log.actorEmail} · {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
