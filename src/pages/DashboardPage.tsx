import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Car,
  HeartHandshake,
  Search,
  Sparkles,
  UserCheck,
  Users
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DisasterMap } from '../components/DisasterMap';
import { DemoBadge, LoadingSkeleton, SimpleBarChart, StatCard, StatusBadge } from '../components/UiPrimitives';

export const DashboardPage: React.FC = () => {
  const { store, loadingData, navigate, loginDemoAccount, runMatchingEngine } = useApp();
  const [quickQuery, setQuickQuery] = useState('');

  const activeDisasters = store.disasters.filter((d) => d.status === 'Active').length;
  const pendingVerif =
    store.missingPersons.filter((m) => m.status === 'Under verification').length +
    store.foundPersons.filter((f) => f.status === 'Pending verification').length;
  const reunifications = store.missingPersons.filter((m) => m.status === 'Reunited').length;
  const lostAssets = store.lostAssets.length;

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search${quickQuery ? `?q=${encodeURIComponent(quickQuery)}` : ''}`);
  };

  if (loadingData) {
    return <LoadingSkeleton rows={5} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Emergency Command Dashboard</h1>
          <p className="text-sm text-slate-500">Live recovery metrics calculated directly from active records.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/report-missing')} className="btn-primary">
            + Report Missing Person
          </button>
          <button type="button" onClick={() => navigate('/report-found')} className="btn-secondary">
            + Report Rescued
          </button>
          <button type="button" onClick={() => runMatchingEngine()} className="btn-secondary">
            <Sparkles className="h-4 w-4 text-orange-600" />
            Run Match Scan
          </button>
        </div>
      </div>

      <form onSubmit={handleQuickSearch} className="command-card p-3 flex gap-2">
        <Search className="h-5 w-5 text-slate-400 my-auto ml-2 shrink-0" />
        <input
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder="Quick search: Case ID, person name, vehicle plate (AP09XY4821), or location..."
          className="flex-1 text-sm focus:outline-none bg-transparent min-w-0"
        />
        <button type="submit" className="btn-primary !py-2">
          Search
        </button>
      </form>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Disasters"
          value={activeDisasters}
          icon={<AlertOctagon className="h-5 w-5" />}
          accent="red"
        />
        <StatCard
          label="Missing Reports"
          value={store.missingPersons.length}
          icon={<Users className="h-5 w-5" />}
          accent="orange"
        />
        <StatCard
          label="Found / Rescued"
          value={store.foundPersons.length}
          icon={<UserCheck className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Reunifications"
          value={reunifications}
          icon={<HeartHandshake className="h-5 w-5" />}
          accent="green"
        />
        <StatCard label="Pending Verification" value={pendingVerif} icon={<Activity className="h-5 w-5" />} />
        <StatCard
          label="Potential Matches"
          value={store.potentialMatches.length}
          icon={<Sparkles className="h-5 w-5" />}
          accent="orange"
        />
        <StatCard label="Lost Assets" value={lostAssets} icon={<Car className="h-5 w-5" />} />
        <StatCard
          label="Recovered Assets"
          value={store.foundAssets.length}
          icon={<Car className="h-5 w-5" />}
          accent="green"
        />
      </div>

      {/* Guided Demo Scenarios */}
      <div className="rounded-xl p-5 bg-navy-900 text-white border border-navy-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
            Guided Demonstration Workflows
          </span>
          <DemoBadge isDemo />
        </div>
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg bg-navy-800 p-4 border border-navy-700 flex items-center justify-between gap-3">
            <div>
              <p className="font-bold text-white">Scenario 1: Family Reunification</p>
              <p className="text-slate-300 mt-1">
                Arjun Rao (CASE-MP-2026-1041) matches Rescued Male at Camp B (88%). Verify & reunite as Responder.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                loginDemoAccount('demo-responder-1');
                navigate('/matching');
              }}
              className="btn-primary !px-3 !py-1.5 text-xs"
            >
              Verify Match
            </button>
          </div>
          <div className="rounded-lg bg-navy-800 p-4 border border-navy-700 flex items-center justify-between gap-3">
            <div>
              <p className="font-bold text-white">Scenario 2: Motorcycle Plate Recovery</p>
              <p className="text-slate-300 mt-1">
                Search exact or partial plate AP09XY4821 across lost and recovered vehicles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/search?q=AP09XY4821&tab=vehicles')}
              className="btn-primary !px-3 !py-1.5 text-xs"
            >
              Search Plate
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <DisasterMap />
        </div>
        <div className="lg:col-span-5 space-y-6">
          <SimpleBarChart
            title="Case Status Distribution"
            items={[
              {
                label: 'Active Missing',
                value: store.missingPersons.filter((m) => m.status === 'Missing').length,
                color: 'bg-red-500'
              },
              {
                label: 'Potential Match / Verification',
                value: store.missingPersons.filter((m) =>
                  ['Potential match', 'Under verification'].includes(m.status)
                ).length,
                color: 'bg-amber-500'
              },
              {
                label: 'Rescued (Found Registry)',
                value: store.foundPersons.length,
                color: 'bg-emerald-500'
              },
              {
                label: 'Reunited',
                value: reunifications,
                color: 'bg-sky-500'
              }
            ]}
          />

          <div className="command-card p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Active Disaster Locations</h3>
            <div className="divide-y divide-slate-100">
              {store.disasters.map((d) => (
                <div key={d.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{d.name}</p>
                      <DemoBadge isDemo={d.isDemo} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{d.affectedLocations.join(' · ')}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="command-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">Recent Missing Person Reports</h3>
            <button type="button" onClick={() => navigate('/missing')} className="text-xs font-semibold text-orange-600">
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {store.missingPersons.slice(0, 4).map((m) => (
              <div key={m.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">{m.fullName}</span>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">{m.caseId}</span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {m.lastKnownLocation} · Age {m.age}
                  </p>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="command-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">Live Activity Feed</h3>
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="text-xs font-semibold text-orange-600"
            >
              All Alerts
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {store.notifications.slice(0, 4).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => navigate(n.route)}
                className="w-full text-left py-2.5 first:pt-0 last:pb-0 hover:bg-slate-50 transition"
              >
                <p className="text-xs font-bold text-slate-900">{n.title}</p>
                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
