import React, { useState } from 'react';
import { ShieldCheck, UserCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/UiPrimitives';

export const ProfilePage: React.FC = () => {
  const { user, store, loginDemoAccount, logout, navigate, updateOwnProfile } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [location, setLocation] = useState(user?.location || '');
  const [organization, setOrganization] = useState(user?.organization || '');

  if (!user) {
    return (
      <div className="max-w-md mx-auto command-card p-8 text-center">
        <UserCircle className="h-10 w-10 text-slate-400 mx-auto" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Not Signed In</h1>
        <p className="mt-1 text-sm text-slate-500">Sign in or choose a Demo Role account to manage your profile.</p>
        <button type="button" onClick={() => navigate('/login')} className="mt-4 btn-primary">
          Go to Sign In
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateOwnProfile({ name, phone, location, organization });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="command-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-navy-900 text-white flex items-center justify-center font-bold text-lg">
              {user.name[0]}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">{user.name}</h1>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase text-navy-900">{user.role}</span>
            <StatusBadge status={user.verified ? 'Verified Account' : 'Unverified / Public'} />
          </div>
        </div>

        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Display Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Organization</label>
            <input value={organization} onChange={(e) => setOrganization(e.target.value)} className="input-field" />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between pt-2">
            <p className="text-xs text-slate-500">
              Role elevation and verification status can only be changed by an Administrator.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={logout} className="btn-secondary text-xs">
                Sign Out
              </button>
              <button type="submit" className="btn-primary text-xs">
                Save Profile
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="command-card p-6 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-orange-600" />
          Demo Role Switcher (Evaluation Mode)
        </h2>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {store.users.slice(0, 4).map((acc) => (
            <button
              key={acc.uid}
              type="button"
              onClick={() => loginDemoAccount(acc.uid)}
              className={`rounded-lg border p-3 text-left text-xs transition ${
                user.uid === acc.uid ? 'border-orange-600 bg-orange-50' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <p className="font-bold text-slate-900">{acc.name}</p>
              <p className="text-slate-500 uppercase font-mono mt-0.5">{acc.role}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
