import React, { useMemo, useState } from 'react';
import { Car, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizePlate } from '../lib/matchingClient';
import { DemoBadge, EmptyState, StatusBadge } from '../components/UiPrimitives';

export const LostFoundAssetsPage: React.FC = () => {
  const { store, navigate, user, isAuthorizedResponder, deleteReport, askConfirm } = useApp();
  const [tab, setTab] = useState<'all' | 'lost' | 'found'>('all');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const combined = useMemo(() => {
    const list = [
      ...(tab === 'found' ? [] : store.lostAssets),
      ...(tab === 'lost' ? [] : store.foundAssets)
    ];
    const q = query.toLowerCase().trim();
    const plateQ = normalizePlate(query);

    return list.filter((a) => {
      if (category !== 'All' && a.category !== category) return false;
      if (!q) return true;
      const hay = `${a.caseId} ${a.title} ${a.manufacturer || ''} ${a.model || ''} ${a.color || ''} ${a.location} ${a.description}`.toLowerCase();
      if (hay.includes(q)) return true;
      if (plateQ && normalizePlate(a.registrationNumber).includes(plateQ)) return true;
      return false;
    });
  }, [store.lostAssets, store.foundAssets, tab, category, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Lost & Found Vehicles & Belongings</h1>
          <p className="text-sm text-slate-500">
            Supports exact, case-insensitive, and partial registration plate matching (e.g., AP09XY4821 or 4821).
          </p>
        </div>
        <button type="button" onClick={() => navigate('/report-asset')} className="btn-primary">
          <Plus className="h-4 w-4" />
          Report Lost / Found Asset
        </button>
      </div>

      <div className="command-card p-4 grid sm:grid-cols-4 gap-3">
        <div className="flex rounded-lg bg-slate-100 p-1">
          {(['all', 'lost', 'found'] as const).map((tKey) => (
            <button
              key={tKey}
              type="button"
              onClick={() => setTab(tKey)}
              className={`flex-1 rounded-md py-1.5 text-xs font-bold capitalize transition ${
                tab === tKey ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tKey}
            </button>
          ))}
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
          <option value="All">All Categories</option>
          {[
            'Motorcycles',
            'Cars',
            'Bicycles',
            'Pets',
            'Documents',
            'Bags',
            'Electronics',
            'Jewellery',
            'Other belongings'
          ].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <div className="relative sm:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by plate (AP09XY4821 / 4821), brand, colour, or location..."
            className="input-field !pl-9"
          />
        </div>
      </div>

      {combined.length === 0 ? (
        <EmptyState
          title="No matching assets or vehicles"
          description="Try a partial registration plate or clear the category filter."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {combined.map((a) => (
            <div key={a.id} className="command-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase text-orange-600">{a.direction}</span>
                    <span className="text-slate-300">·</span>
                    <h3 className="text-base font-extrabold text-slate-900">{a.title}</h3>
                    <DemoBadge isDemo={a.isDemo} />
                  </div>
                  <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                    {a.caseId} · {a.category}
                    {a.registrationNumber ? ` · Plate: ${a.registrationNumber}` : ''}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </div>

              {a.photos[0] && (
                <img
                  src={a.photos[0]}
                  alt={a.title}
                  referrerPolicy="no-referrer"
                  className="h-40 w-full object-cover rounded-lg border border-slate-200"
                />
              )}

              <div className="text-xs text-slate-600 space-y-1">
                {(a.manufacturer || a.model || a.color) && (
                  <p>
                    <strong className="text-slate-800">Details:</strong>{' '}
                    {[a.manufacturer, a.model, a.color, a.vehicleType].filter(Boolean).join(' · ')}
                  </p>
                )}
                <p>
                  <strong className="text-slate-800">Location:</strong> {a.location} ({a.dateEvent})
                </p>
                <p>{a.description}</p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Private owner contact hidden publicly</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/matching')}
                    className="text-orange-600 font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    <Car className="h-3.5 w-3.5" />
                    View Potential Matches
                  </button>
                  {user && (user.uid === a.createdBy || isAuthorizedResponder) && (
                    <button
                      type="button"
                      onClick={() =>
                        askConfirm(
                          `Delete ${a.caseId}?`,
                          'This will permanently remove this asset report.',
                          () => void deleteReport(a.direction === 'lost' ? 'lostAssets' : 'foundAssets', a.id)
                        )
                      }
                      className="text-red-700 font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
