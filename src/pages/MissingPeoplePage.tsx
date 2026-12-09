import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Shield, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CaseStatus, MissingPersonReport } from '../types';
import { DemoBadge, EmptyState, StatusBadge } from '../components/UiPrimitives';

export const MissingPeoplePage: React.FC = () => {
  const { store, navigate, user, isAuthorizedResponder, updateMissingReport, deleteReport, askConfirm, runMatchingEngine } = useApp();
  const [query, setQuery] = useState('');
  const [gender, setGender] = useState('All');
  const [status, setStatus] = useState('All');
  const [disasterId, setDisasterId] = useState('All');
  const [ageRange, setAgeRange] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [editing, setEditing] = useState<MissingPersonReport | null>(null);
  const [editLocation, setEditLocation] = useState('');
  const [editClothing, setEditClothing] = useState('');
  const [editStatus, setEditStatus] = useState<CaseStatus>('Missing');

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return store.missingPersons.filter((m) => {
      if (gender !== 'All' && m.gender !== gender) return false;
      if (status !== 'All' && m.status !== status) return false;
      if (disasterId !== 'All' && m.disasterId !== disasterId) return false;
      if (dateFilter && m.dateLastSeen !== dateFilter) return false;
      if (ageRange === '0-17' && m.age >= 18) return false;
      if (ageRange === '18-59' && (m.age < 18 || m.age > 59)) return false;
      if (ageRange === '60+' && m.age < 60) return false;
      if (!q) return true;
      const hay = `${m.fullName} ${m.caseId} ${m.lastKnownLocation} ${m.clothingDescription} ${m.tattoos} ${m.scars} ${m.birthmarks} ${m.distinguishingMarks}`.toLowerCase();
      return hay.includes(q);
    });
  }, [store.missingPersons, query, gender, status, disasterId, ageRange, dateFilter]);

  const startEdit = (m: MissingPersonReport) => {
    setEditing(m);
    setEditLocation(m.lastKnownLocation);
    setEditClothing(m.clothingDescription);
    setEditStatus(m.status);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await updateMissingReport(editing.id, {
      lastKnownLocation: editLocation,
      clothingDescription: editClothing,
      status: isAuthorizedResponder ? editStatus : editing.status
    });
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Missing People Registry</h1>
          <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
            Private reporter phone and email contacts are isolated and never shown publicly.
          </p>
        </div>
        <button type="button" onClick={() => navigate('/report-missing')} className="btn-primary">
          <Plus className="h-4 w-4" />
          Report Missing Person
        </button>
      </div>

      <div className="command-card p-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, Case ID, location, marks, clothing..."
            className="input-field !pl-9"
          />
        </div>
        <select value={ageRange} onChange={(e) => setAgeRange(e.target.value)} className="input-field">
          <option value="All">All Ages</option>
          <option value="0-17">Child (0-17)</option>
          <option value="18-59">Adult (18-59)</option>
          <option value="60+">Senior (60+)</option>
        </select>
        <select value={gender} onChange={(e) => setGender(e.target.value)} className="input-field">
          <option value="All">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
          <option value="All">All Statuses</option>
          <option value="Missing">Missing</option>
          <option value="Potential match">Potential match</option>
          <option value="Under verification">Under verification</option>
          <option value="Located">Located</option>
          <option value="Reunited">Reunited</option>
          <option value="Closed">Closed</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="input-field"
          aria-label="Filter by date last seen"
        />
        <select
          value={disasterId}
          onChange={(e) => setDisasterId(e.target.value)}
          className="input-field sm:col-span-2 lg:col-span-6"
        >
          <option value="All">All Disaster Events</option>
          {store.disasters.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching missing-person records"
          description="Try clearing a filter or submit a new missing-person report."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setGender('All');
                setStatus('All');
                setDisasterId('All');
                setAgeRange('All');
                setDateFilter('');
              }}
              className="btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((m) => {
            const canEdit = user && (user.uid === m.createdBy || isAuthorizedResponder);
            return (
              <div key={m.id} className="command-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">{m.fullName}</h3>
                      <DemoBadge isDemo={m.isDemo} />
                    </div>
                    <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                      {m.caseId} · Age {m.age} · {m.gender} · {m.height}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>

                {m.photos[0] && (
                  <img
                    src={m.photos[0]}
                    alt={m.fullName}
                    referrerPolicy="no-referrer"
                    className="h-44 w-full object-cover rounded-lg border border-slate-200"
                  />
                )}

                <div className="text-xs text-slate-600 space-y-1">
                  <p>
                    <strong className="text-slate-800">Last Known Location:</strong> {m.lastKnownLocation} ({m.dateLastSeen})
                  </p>
                  <p>
                    <strong className="text-slate-800">Clothing:</strong> {m.clothingDescription}
                  </p>
                  <p>
                    <strong className="text-slate-800">Distinguishing Marks:</strong>{' '}
                    {[m.tattoos, m.scars, m.birthmarks, m.distinguishingMarks].filter(Boolean).join('; ') || 'None specified'}
                  </p>
                  <p>
                    <strong className="text-slate-800">Contact:</strong> Protected privately (Reported by {m.reporterName})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={async () => {
                      await runMatchingEngine();
                      navigate('/matching');
                    }}
                    className="btn-secondary !py-1.5 !px-3 text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-orange-600" />
                    Check Matches
                  </button>
                  {canEdit && (
                    <>
                      <button type="button" onClick={() => startEdit(m)} className="btn-secondary !py-1.5 !px-3 text-xs">
                        <Edit3 className="h-3.5 w-3.5" />
                        Update Report
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askConfirm(
                            `Delete ${m.caseId}?`,
                            'This will permanently remove this missing-person report from the database.',
                            () => void deleteReport('missingPersons', m.id)
                          )
                        }
                        className="btn-secondary !py-1.5 !px-3 text-xs text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-navy-950/70 flex items-center justify-center p-4">
          <form onSubmit={saveEdit} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <h3 className="font-bold text-slate-900">Update {editing.caseId}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Last Known Location</label>
              <input value={editLocation} onChange={(e) => setEditLocation(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Clothing Description</label>
              <input value={editClothing} onChange={(e) => setEditClothing(e.target.value)} className="input-field" required />
            </div>
            {isAuthorizedResponder && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Responder Case Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as CaseStatus)}
                  className="input-field"
                >
                  <option value="Missing">Missing</option>
                  <option value="Potential match">Potential match</option>
                  <option value="Under verification">Under verification</option>
                  <option value="Located">Located</option>
                  <option value="Reunited">Reunited</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
