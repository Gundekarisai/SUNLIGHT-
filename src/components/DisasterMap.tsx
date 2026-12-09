import React, { useState } from 'react';
import { MapPin, Navigation, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchNearbyReports } from '../services/dataService';

export const DisasterMap: React.FC<{ heightClass?: string }> = ({ heightClass = 'h-80' }) => {
  const { store, pushToast } = useApp();
  const [layers, setLayers] = useState({
    disasters: true,
    missing: true,
    found: true,
    assets: true
  });
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [selectedPin, setSelectedPin] = useState<{ title: string; subtitle: string; type: string } | null>(null);

  const handleFetchNearby = async () => {
    setLoadingNearby(true);
    try {
      let coords: { lat?: number; lng?: number; x?: number; y?: number } = { x: 50, y: 50 };
      if ('geolocation' in navigator) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 })
          );
          coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        } catch {
          // Use default command sector center if permission declined
        }
      }
      const res = await fetchNearbyReports({ ...coords, radiusKm: 50 });
      if (res?.reports?.length) {
        const nearest = res.reports[0];
        setSelectedPin({
          title: `${nearest.title} (${nearest.caseId})`,
          subtitle: `${nearest.location} · ~${nearest.distanceKm} km away (${res.count} within 50 km)`,
          type: 'Nearest Live Report'
        });
      } else {
        pushToast('No reports within 50 km returned from backend', 'info');
      }
    } finally {
      setLoadingNearby(false);
    }
  };

  return (
    <div className="command-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-orange-600" />
            Disaster & Case Geographic Overview (Simulated Coordinates)
          </h3>
          <p className="text-xs text-slate-500">Sensitive recovery coordinates are excluded from public map layers.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleFetchNearby}
            disabled={loadingNearby}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
          >
            <Navigation className="h-3 w-3 text-orange-600" />
            {loadingNearby ? 'Locating...' : 'Nearby'}
          </button>
          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 text-xs">
            {([
              ['disasters', 'Disasters'],
              ['missing', 'Missing'],
              ['found', 'Rescued'],
              ['assets', 'Assets']
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  layers[key] ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`relative w-full ${heightClass} rounded-xl bg-navy-900 overflow-hidden border border-slate-700`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-35">
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#334155" strokeWidth="0.4" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#grid)" />
          <path d="M0 30 Q 35 45, 55 48 T 100 65" fill="none" stroke="#38BDF8" strokeWidth="3.5" opacity="0.7" />
        </svg>

        {layers.disasters &&
          store.disasters.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() =>
                setSelectedPin({ title: d.name, subtitle: `${d.category} · ${d.status}`, type: 'Disaster Zone' })
              }
              style={{ left: `${d.coordinates.x}%`, top: `${d.coordinates.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              title={d.name}
            >
              <span className="block h-12 w-12 rounded-full bg-red-500/20 border border-red-400/60" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="h-3.5 w-3.5 rounded-full bg-red-500 ring-2 ring-white" />
              </span>
            </button>
          ))}

        {layers.missing &&
          store.missingPersons.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                setSelectedPin({
                  title: `${m.fullName} (${m.caseId})`,
                  subtitle: `Last seen: ${m.lastKnownLocation}`,
                  type: 'Missing Person'
                })
              }
              style={{ left: `${m.coordinates?.x || 50}%`, top: `${m.coordinates?.y || 50}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-orange-500 ring-2 ring-white hover:scale-125 transition"
              title={m.caseId}
            />
          ))}

        {layers.found &&
          store.foundPersons.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() =>
                setSelectedPin({
                  title: `${f.caseId} · ${f.hospitalOrShelter}`,
                  subtitle: `Rescued at: ${f.rescueLocation}`,
                  type: 'Rescued / Shelter'
                })
              }
              style={{ left: `${f.coordinates?.x || 55}%`, top: `${f.coordinates?.y || 47}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-white hover:scale-125 transition"
              title={f.caseId}
            />
          ))}

        {layers.assets &&
          [...store.lostAssets, ...store.foundAssets].map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() =>
                setSelectedPin({
                  title: `${a.title} (${a.caseId})`,
                  subtitle: `${a.direction.toUpperCase()} · ${a.location}`,
                  type: 'Asset / Vehicle'
                })
              }
              style={{ left: `${a.coordinates?.x || 52}%`, top: `${a.coordinates?.y || 49}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 h-3 w-3 rotate-45 bg-sky-400 ring-1 ring-white hover:scale-125 transition"
              title={a.caseId}
            />
          ))}

        {selectedPin && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm rounded-lg bg-navy-950/95 border border-slate-700 p-3 text-white shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-orange-400">{selectedPin.type}</span>
              <button
                type="button"
                onClick={() => setSelectedPin(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <p className="text-xs font-bold mt-0.5">{selectedPin.title}</p>
            <p className="text-[11px] text-slate-300 mt-0.5">{selectedPin.subtitle}</p>
          </div>
        )}

        <div className="absolute top-3 right-3 rounded bg-navy-950/85 px-2.5 py-1 text-[11px] text-slate-200 flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-emerald-400" />
          Privacy Zone Active
        </div>
      </div>
    </div>
  );
};
