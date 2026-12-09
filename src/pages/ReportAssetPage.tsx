import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/apiClient';
import type { AssetCategory } from '../types';
import { PhotoUploader } from '../components/UiPrimitives';

const VEHICLE_CATEGORIES: AssetCategory[] = ['Motorcycles', 'Cars', 'Bicycles'];

export const ReportAssetPage: React.FC = () => {
  const { store, createAssetReport, navigate, pushToast, user } = useApp();
  const [direction, setDirection] = useState<'lost' | 'found'>('lost');
  const [category, setCategory] = useState<AssetCategory>('Motorcycles');
  const [photos, setPhotos] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    registrationNumber: '',
    manufacturer: '',
    model: '',
    color: '',
    vehicleType: '',
    location: '',
    dateEvent: new Date().toISOString().slice(0, 10),
    description: '',
    disasterId: store.disasters[0]?.id || '',
    privateContact: user?.phone || ''
  });

  const isVehicle = VEHICLE_CATEGORIES.includes(category);

  const handleAiExtract = async () => {
    const first = photos[0];
    if (!first || !first.startsWith('data:image/')) {
      pushToast('Upload a local image first to extract non-sensitive descriptors.', 'info');
      return;
    }
    setAnalyzing(true);
    try {
      const mimeMatch = first.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
      const mimeType = mimeMatch?.[1] || 'image/jpeg';
      const res = await apiRequest<{ description?: string | null; fallbackUsed?: boolean }>('/api/match', {
        method: 'POST',
        body: JSON.stringify({ action: 'analyze-asset-image', imageBase64: first, mimeType })
      });
      if (res?.description) {
        setForm((f) => ({
          ...f,
          description: f.description ? `${f.description}\nAI Visual Notes: ${res.description}` : res.description!
        }));
        pushToast('AI extracted non-sensitive attributes into description.', 'success');
      } else {
        pushToast('Gemini image helper unavailable or quota reached; please enter description manually.', 'warning');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createAssetReport({
        direction,
        category,
        title: form.title,
        registrationNumber: isVehicle ? form.registrationNumber : undefined,
        manufacturer: isVehicle ? form.manufacturer : undefined,
        model: isVehicle ? form.model : undefined,
        color: form.color,
        vehicleType: isVehicle ? form.vehicleType : undefined,
        photos,
        location: form.location,
        dateEvent: form.dateEvent,
        description: form.description,
        disasterId: form.disasterId,
        privateContact: form.privateContact
      });
      navigate('/assets');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Report Lost or Recovered Asset</h1>
        <p className="text-sm text-slate-500">
          Report missing or recovered motorcycles, cars, bicycles, pets, documents, bags, electronics, or jewellery.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="command-card p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Report Type</label>
            <div className="flex rounded-lg bg-slate-100 p-1">
              {(['lost', 'found'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirection(d)}
                  className={`flex-1 rounded-md py-2 text-xs font-bold capitalize ${
                    direction === d ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {d === 'lost' ? 'Lost Asset' : 'Found / Recovered'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AssetCategory)}
              className="input-field"
            >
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
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Short Title *</label>
            <input
              required
              placeholder="e.g. Honda Shine 125cc Black/Red or Blue Passport Pouch"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
            />
          </div>

          {isVehicle && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Number</label>
                <input
                  placeholder="e.g. AP09XY4821"
                  value={form.registrationNumber}
                  onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                  className="input-field uppercase font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Manufacturer</label>
                <input
                  placeholder="e.g. Honda, TVS, Maruti"
                  value={form.manufacturer}
                  onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Model</label>
                <input
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</label>
                <input
                  placeholder="e.g. Two-Wheeler, Hatchback"
                  value={form.vehicleType}
                  onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                  className="input-field"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Colour</label>
            <input
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
            <input
              type="date"
              required
              value={form.dateEvent}
              onChange={(e) => setForm({ ...form, dateEvent: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {direction === 'lost' ? 'Last Known Location *' : 'Recovery Location *'}
            </label>
            <input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Associated Disaster</label>
            <select
              value={form.disasterId}
              onChange={(e) => setForm({ ...form, disasterId: e.target.value })}
              className="input-field"
            >
              {store.disasters.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <PhotoUploader photos={photos} onChange={setPhotos} multiple label="Asset Photographs" />
        {photos.length > 0 && (
          <button type="button" onClick={handleAiExtract} disabled={analyzing} className="btn-secondary text-xs">
            <Sparkles className="h-3.5 w-3.5 text-orange-600" />
            {analyzing ? 'Extracting visual descriptors...' : 'Optional: Extract Vehicle/Item Description with AI'}
          </button>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Identifying Details *</label>
          <textarea
            required
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
            placeholder="Stickers, dents, documents inside, collar colour, etc."
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Private Contact (Never Shown Publicly)</label>
          <input
            value={form.privateContact}
            onChange={(e) => setForm({ ...form, privateContact: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => navigate('/assets')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting...' : 'Submit Asset Report'}
          </button>
        </div>
      </form>
    </div>
  );
};
