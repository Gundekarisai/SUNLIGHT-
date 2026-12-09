import React, { useEffect, useMemo, useState } from 'react';
import { Flag, Search, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizePlate, normalizeText } from '../lib/matchingClient';
import { DemoBadge, EmptyState, StatusBadge } from '../components/UiPrimitives';

type SearchTab = 'people' | 'rescued' | 'vehicles' | 'belongings';

export const UnifiedSearchPage: React.FC = () => {
  const { store, pushToast, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('people');
  const [disasterFilter, setDisasterFilter] = useState('All');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    const tabParam = params.get('tab') as SearchTab | null;
    if (qParam) setQuery(qParam);
    if (tabParam && ['people', 'rescued', 'vehicles', 'belongings'].includes(tabParam)) {
      setTab(tabParam);
    }
  }, []);

  const disasterNameById = useMemo(() => {
    const map = new Map<string, string>();
    store.disasters.forEach((d) => map.set(d.id, d.name));
    return map;
  }, [store.disasters]);

  const results = useMemo(() => {
    const nq = normalizeText(query);
    const pq = normalizePlate(query);

    const explain = (fields: { label: string; value?: string }[], isVehicle = false) => {
      if (!nq) return 'Showing active registry entry';
      const reasons: string[] = [];
      for (const f of fields) {
        if (!f.value) continue;
        if (normalizeText(f.value).includes(nq)) reasons.push(`Matched ${f.label}`);
      }
      if (isVehicle && pq) {
        const reg = fields.find((f) => f.label === 'Registration Plate')?.value;
        if (reg && normalizePlate(reg).includes(pq)) {
          reasons.push(normalizePlate(reg) === pq ? 'Exact Registration Plate Match' : 'Partial Registration Plate Match');
        }
      }
      return reasons.join(' · ');
    };

    if (tab === 'people') {
      return store.missingPersons
        .filter((m) => disasterFilter === 'All' || m.disasterId === disasterFilter)
        .map((m) => {
          const dName = disasterNameById.get(m.disasterId) || '';
          const reason = explain([
            { label: 'Name', value: m.fullName },
            { label: 'Case ID', value: m.caseId },
            { label: 'Location', value: m.lastKnownLocation },
            { label: 'Clothing & Marks', value: `${m.clothingDescription} ${m.tattoos} ${m.scars} ${m.distinguishingMarks}` },
            { label: 'Disaster', value: dName }
          ]);
          return {
            id: m.id,
            caseId: m.caseId,
            title: m.fullName,
            subtitle: `Age ${m.age} · ${m.gender} · ${m.height}`,
            location: m.lastKnownLocation,
            date: m.dateLastSeen,
            status: m.status,
            photo: m.photos[0],
            description: m.clothingDescription,
            reason,
            isDemo: m.isDemo
          };
        })
        .filter((r) => !nq || Boolean(r.reason));
    }

    if (tab === 'rescued') {
      return store.foundPersons
        .filter((f) => disasterFilter === 'All' || f.disasterId === disasterFilter)
        .map((f) => {
          const dName = disasterNameById.get(f.disasterId) || '';
          const reason = explain([
            { label: 'Name', value: f.unidentified ? 'Unidentified' : f.approximateName },
            { label: 'Case ID', value: f.caseId },
            { label: 'Shelter / Location', value: `${f.rescueLocation} ${f.hospitalOrShelter}` },
            { label: 'Clothing & Marks', value: `${f.clothing} ${f.distinguishingMarks}` },
            { label: 'Disaster', value: dName }
          ]);
          return {
            id: f.id,
            caseId: f.caseId,
            title: f.unidentified ? 'Unidentified Survivor' : f.approximateName,
            subtitle: `~Age ${f.approximateAge} · ${f.condition} · ${f.hospitalOrShelter}`,
            location: f.rescueLocation,
            date: f.foundDateTime.slice(0, 10),
            status: f.status,
            photo: f.photoConsent ? f.photo : undefined,
            description: f.clothing,
            reason,
            isDemo: f.isDemo
          };
        })
        .filter((r) => !nq || Boolean(r.reason));
    }

    const allAssets = [...store.lostAssets, ...store.foundAssets].filter(
      (a) => disasterFilter === 'All' || a.disasterId === disasterFilter
    );
    const vehicleCats = ['Motorcycles', 'Cars', 'Bicycles'];
    const filteredAssets = allAssets.filter((a) =>
      tab === 'vehicles' ? vehicleCats.includes(a.category) : !vehicleCats.includes(a.category)
    );

    return filteredAssets
      .map((a) => {
        const dName = disasterNameById.get(a.disasterId) || '';
        const reason = explain(
          [
            { label: 'Title', value: a.title },
            { label: 'Case ID', value: a.caseId },
            { label: 'Registration Plate', value: a.registrationNumber },
            { label: 'Category & Brand', value: `${a.category} ${a.manufacturer || ''} ${a.model || ''} ${a.color || ''}` },
            { label: 'Location', value: a.location },
            { label: 'Description', value: a.description },
            { label: 'Disaster', value: dName }
          ],
          tab === 'vehicles'
        );
        return {
          id: a.id,
          caseId: a.caseId,
          title: `${a.direction.toUpperCase()}: ${a.title}`,
          subtitle: `${a.category}${a.registrationNumber ? ` · Plate ${a.registrationNumber}` : ''}`,
          location: a.location,
          date: a.dateEvent,
          status: a.status,
          photo: a.photos[0],
          description: a.description,
          reason,
          isDemo: a.isDemo
        };
      })
      .filter((r) => !nq || Boolean(r.reason));
  }, [store, query, tab, disasterFilter, disasterNameById]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Unified Disaster Recovery Search</h1>
        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
          <Shield className="h-3.5 w-3.5 text-emerald-600" />
          Restricted unidentified deceased records and private reporter contacts are excluded from public search.
        </p>
      </div>

      <div className="command-card p-4 space-y-3">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, Case ID, vehicle plate (AP09XY4821 / 4821), location, or disaster..."
              className="input-field !pl-9"
            />
          </div>
          <select
            value={disasterFilter}
            onChange={(e) => setDisasterFilter(e.target.value)}
            className="input-field"
          >
            <option value="All">All Disasters</option>
            {store.disasters.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100">
          {([
            ['people', '1. People (Missing)'],
            ['rescued', '2. Rescued'],
            ['vehicles', '3. Vehicles'],
            ['belongings', '4. Belongings']
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex-1 min-w-[120px] rounded-md px-3 py-2 text-xs font-bold transition whitespace-nowrap ${
                tab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          title="No public records matched your search"
          description="Try a partial registration number, alternate spelling, or switch tabs."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {results.map((r) => (
            <div key={r.id} className="command-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{r.title}</h3>
                    <DemoBadge isDemo={r.isDemo} />
                  </div>
                  <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                    {r.caseId} · {r.subtitle}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>

              {r.photo && (
                <img
                  src={r.photo}
                  alt={r.caseId}
                  referrerPolicy="no-referrer"
                  className="h-36 w-full object-cover rounded-lg border border-slate-200"
                />
              )}

              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <strong className="text-slate-800">Approximate Location:</strong> {r.location} ({r.date})
                </p>
                <p>{r.description}</p>
                <p className="text-orange-700 font-semibold pt-1">Match Basis: {r.reason}</p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    pushToast(`Possible match tip flagged for responder review on ${r.caseId}`, 'info');
                    navigate('/matching');
                  }}
                  className="btn-secondary !py-1.5 !px-3 text-xs"
                >
                  <Flag className="h-3.5 w-3.5 text-orange-600" />
                  Report Possible Match
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
