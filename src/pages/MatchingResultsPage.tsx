import React, { useState } from 'react';
import { CheckCircle2, Lock, RefreshCw, ShieldAlert, Sparkles, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoBadge, EmptyState, StatusBadge } from '../components/UiPrimitives';

export const MatchingResultsPage: React.FC = () => {
  const { store, isAuthorizedResponder, runMatchingEngine, updateMatchStatus, askConfirm } = useApp();
  const [filterType, setFilterType] = useState<'all' | 'missing-found' | 'missing-restricted' | 'asset-asset'>('all');
  const [running, setRunning] = useState(false);

  const visibleMatches = store.potentialMatches.filter((m) => {
    if (m.restricted && !isAuthorizedResponder) return false;
    if (filterType !== 'all' && m.matchType !== filterType) return false;
    return true;
  });

  const handleRun = async () => {
    setRunning(true);
    try {
      await runMatchingEngine();
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Intelligent Matching Results</h1>
          <p className="text-sm text-slate-500">
            Weighted fuzzy scoring across people, restricted cases (authorized only), vehicles, and belongings.
          </p>
        </div>
        <button type="button" onClick={handleRun} disabled={running} className="btn-primary">
          <RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Scanning Records...' : 'Re-Run Matching Engine'}
        </button>
      </div>

      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>Human-in-the-Loop Safeguard:</strong> Percentages (90–100% Very strong · 75–89% Strong · 50–74%
          Possible · &lt;50% Low similarity) are search-ranking scores, not automated identity confirmations. Authorized
          responder verification is mandatory before reunification.
        </div>
      </div>

      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70">
        {([
          ['all', 'All Candidates'],
          ['missing-found', 'Missing ↔ Rescued'],
          ['asset-asset', 'Vehicles & Belongings'],
          ...(isAuthorizedResponder ? ([['missing-restricted', 'Confidential Restricted']] as const) : [])
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterType(key)}
            className={`rounded-md px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
              filterType === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visibleMatches.length === 0 ? (
        <EmptyState
          title="No candidate matches in this view"
          description="Click Re-Run Matching Engine after adding new missing, rescued, or asset reports."
        />
      ) : (
        <div className="space-y-4">
          {visibleMatches.map((m) => (
            <div key={m.id} className="command-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Sparkles className="h-3.5 w-3.5 text-orange-600" />
                    <span className="font-semibold text-slate-700">{m.band}</span>
                    {m.restricted && (
                      <span className="inline-flex items-center gap-1 font-bold text-red-700">
                        · <Lock className="h-3 w-3" /> Restricted Authority Review
                      </span>
                    )}
                    <DemoBadge isDemo={m.isDemo} />
                  </div>
                  <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                    {m.sourceLabel} <span className="text-orange-600 mx-1">↔</span> {m.targetLabel}
                  </h3>
                  <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                    {m.sourceCaseId} ↔ {m.targetCaseId}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-extrabold text-orange-600 tabular-nums">{m.score}%</p>
                  <StatusBadge status={m.status} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-100">
                <div>
                  <p className="font-bold text-emerald-700 mb-1">Matching Characteristics</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                    {m.matchingCharacteristics.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-bold text-slate-600 mb-1">Differences / Notes</p>
                  {m.differences.length ? (
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                      {m.differences.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">No conflicting descriptors detected.</p>
                  )}
                </div>
              </div>

              {isAuthorizedResponder && (
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => updateMatchStatus(m.id, 'Under verification')}
                    className="btn-secondary !py-1.5 !px-3 text-xs"
                  >
                    Mark Under Verification
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      askConfirm(
                        'Confirm Verified Reunification / Recovery?',
                        `This will mark ${m.sourceCaseId} and ${m.targetCaseId} as Reunited/Returned and notify relevant parties.`,
                        () => updateMatchStatus(m.id, 'Confirmed Reunification')
                      )
                    }
                    className="btn-primary !py-1.5 !px-3 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Reunification
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMatchStatus(m.id, 'Dismissed')}
                    className="btn-secondary !py-1.5 !px-3 text-xs text-red-700"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Dismiss Candidate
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
