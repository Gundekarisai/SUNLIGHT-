import React, { useState } from 'react';
import { AlertOctagon, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DisasterEvent } from '../types';
import { DemoBadge, StatusBadge } from '../components/UiPrimitives';

export const DisasterManagementPage: React.FC = () => {
  const { store, isAdmin, createDisaster, navigate } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [selectedDisasterId, setSelectedDisasterId] = useState<string>(store.disasters[0]?.id || '');
  const [form, setForm] = useState({
    name: '',
    category: 'Flood' as DisasterEvent['category'],
    description: '',
    affectedLocations: '',
    startDate: new Date().toISOString().slice(0, 10),
    status: 'Active' as DisasterEvent['status'],
    emergencyInstructions: '',
    organization: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createDisaster({
      ...form,
      affectedLocations: form.affectedLocations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      coordinates: { x: 48 + Math.random() * 20, y: 40 + Math.random() * 20 }
    });
    setSelectedDisasterId(created.id);
    setShowForm(false);
  };

  const selectedMissing = store.missingPersons.filter((m) => m.disasterId === selectedDisasterId);
  const selectedAssets = [...store.lostAssets, ...store.foundAssets].filter(
    (a) => a.disasterId === selectedDisasterId
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Disaster Events & Operations</h1>
          <p className="text-sm text-slate-500">View active emergency advisories and disaster-specific case counts.</p>
        </div>
        {isAdmin && (
          <button type="button" onClick={() => setShowForm((s) => !s)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Declare Disaster Event
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <form onSubmit={handleSubmit} className="command-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Create New Disaster Event</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Disaster Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as any })}
              className="input-field"
            >
              {['Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Tsunami', 'Building Collapse', 'Fire', 'Major Accident', 'Other'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <input
              required
              placeholder="Affected Locations (comma separated)"
              value={form.affectedLocations}
              onChange={(e) => setForm({ ...form, affectedLocations: e.target.value })}
              className="input-field sm:col-span-2"
            />
            <input
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="Responsible Response Organization"
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              className="input-field"
            />
            <textarea
              required
              rows={2}
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field sm:col-span-2"
            />
            <textarea
              required
              rows={2}
              placeholder="Emergency Instructions for Citizens"
              value={form.emergencyInstructions}
              onChange={(e) => setForm({ ...form, emergencyInstructions: e.target.value })}
              className="input-field sm:col-span-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Publish Disaster Event
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {store.disasters.map((d) => {
          const isSelected = d.id === selectedDisasterId;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDisasterId(d.id)}
              className={`command-card p-5 text-left transition ${
                isSelected ? 'ring-2 ring-orange-600 border-orange-600' : 'hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertOctagon className="h-4 w-4 text-red-600" />
                    <h3 className="text-base font-extrabold text-slate-900">{d.name}</h3>
                    <DemoBadge isDemo={d.isDemo} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {d.category} · Started {d.startDate} · {d.organization}
                  </p>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <p className="mt-2.5 text-xs text-slate-700">{d.description}</p>
              <div className="mt-3 rounded-lg bg-orange-50 border border-orange-200 p-2.5 text-xs text-orange-900">
                <strong>Instructions:</strong> {d.emergencyInstructions}
              </div>
            </button>
          );
        })}
      </div>

      {selectedDisasterId && (
        <div className="command-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 tabular-nums">
              Disaster-Specific Records ({selectedMissing.length} Missing · {selectedAssets.length} Assets)
            </h3>
            <button type="button" onClick={() => navigate('/missing')} className="text-xs font-semibold text-orange-600">
              Open Full Missing Registry
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {selectedMissing.map((m) => (
              <div key={m.id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{m.fullName}</p>
                  <p className="text-slate-500">
                    {m.caseId} · {m.lastKnownLocation}
                  </p>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
