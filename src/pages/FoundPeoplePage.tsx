import React, { useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { FoundPersonReport } from '../types';
import { DemoBadge, EmptyState, StatusBadge } from '../components/UiPrimitives';

export const FoundPeoplePage: React.FC = () => {
  const { store, navigate, user, isAuthorizedResponder, updateFoundStatus, deleteReport, askConfirm } = useApp();
  const [query, setQuery] = useState('');

  const filtered = store.foundPersons.filter((f) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return `${f.approximateName} ${f.caseId} ${f.rescueLocation} ${f.hospitalOrShelter} ${f.clothing} ${f.distinguishingMarks}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Found & Rescued People</h1>
          <p className="text-sm text-slate-500">Alive survivors registered at relief camps, shelters, and hospitals.</p>
        </div>
        <button type="button" onClick={() => navigate('/report-found')} className="btn-primary">
          <Plus className="h-4 w-4" />
          Report Found / Rescued
        </button>
      </div>

      <div className="command-card p-3 relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-6 top-6" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search rescued registry by shelter, name, Case ID, or marks..."
          className="input-field !pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No found-person records" description="No rescued survivor reports match your query." />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((f) => (
            <div key={f.id} className="command-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {f.unidentified ? 'Unidentified Survivor' : f.approximateName}
                    </h3>
                    <DemoBadge isDemo={f.isDemo} />
                  </div>
                  <p className="text-xs font-mono text-slate-500 tabular-nums">
                    {f.caseId} · ~Age {f.approximateAge} · {f.gender}
                  </p>
                </div>
                <StatusBadge status={f.status} />
              </div>

              {f.photo && f.photoConsent && (
                <img
                  src={f.photo}
                  alt={f.caseId}
                  referrerPolicy="no-referrer"
                  className="h-40 w-full object-cover rounded-lg border border-slate-200"
                />
              )}

              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <strong className="text-slate-800">Hospital / Shelter:</strong> {f.hospitalOrShelter}
                </p>
                <p>
                  <strong className="text-slate-800">Rescue Location:</strong> {f.rescueLocation}
                </p>
                <p>
                  <strong className="text-slate-800">Condition:</strong> {f.condition}
                </p>
                <p>
                  <strong className="text-slate-800">Clothing:</strong> {f.clothing}
                </p>
                <p>
                  <strong className="text-slate-800">Marks:</strong> {f.distinguishingMarks || 'None logged'}
                </p>
              </div>

              {(isAuthorizedResponder || (user && user.uid === f.createdBy && f.createdBy !== 'public-web')) && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {isAuthorizedResponder ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">Responder Status:</span>
                      <select
                        value={f.status}
                        onChange={(e) => updateFoundStatus(f.id, e.target.value as FoundPersonReport['status'])}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="Pending verification">Pending verification</option>
                        <option value="Verified rescued">Verified rescued</option>
                        <option value="Potential match">Potential match</option>
                        <option value="Reunited">Reunited</option>
                      </select>
                    </div>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      askConfirm(
                        `Delete ${f.caseId}?`,
                        'This will permanently remove this rescued-person record.',
                        () => void deleteReport('foundPersons', f.id)
                      )
                    }
                    className="btn-secondary !py-1 !px-2.5 text-xs text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
