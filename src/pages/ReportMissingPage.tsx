import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { PhotoUploader } from '../components/UiPrimitives';

export const ReportMissingPage: React.FC = () => {
  const { store, createMissingReport, navigate, user } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [form, setForm] = useState({
    fullName: '',
    age: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    height: '',
    weight: '',
    lastKnownLocation: '',
    dateLastSeen: new Date().toISOString().slice(0, 10),
    clothingDescription: '',
    hairDescription: '',
    eyeDescription: '',
    tattoos: '',
    scars: '',
    birthmarks: '',
    distinguishingMarks: '',
    reporterName: user?.name || '',
    reporterPhone: user?.phone || '',
    reporterEmail: user?.email || '',
    disasterId: store.disasters[0]?.id || '',
    additionalInfo: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createMissingReport({
        ...form,
        age: Number(form.age) || 0,
        photos
      });
      navigate('/missing');
    } finally {
      setSubmitting(false);
    }
  };

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Report a Missing Person</h1>
        <p className="text-sm text-slate-500">
          Provide physical and last-known location details. Reporter phone and email are stored privately and never shown publicly.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="command-card p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input required value={form.fullName} onChange={(e) => set('fullName', e.target.value)} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age *</label>
              <input
                type="number"
                min="0"
                max="120"
                required
                value={form.age}
                onChange={(e) => set('age', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
              <select value={form.gender} onChange={(e) => set('gender', e.target.value)} className="input-field">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Height *</label>
            <input
              required
              placeholder="e.g. 5 ft 8 in (173 cm)"
              value={form.height}
              onChange={(e) => set('height', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Approximate Weight (Optional)</label>
            <input
              placeholder="e.g. 68 kg"
              value={form.weight}
              onChange={(e) => set('weight', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Last Known Location *</label>
            <input
              required
              value={form.lastKnownLocation}
              onChange={(e) => set('lastKnownLocation', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date Last Seen *</label>
            <input
              type="date"
              required
              value={form.dateLastSeen}
              onChange={(e) => set('dateLastSeen', e.target.value)}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Associated Disaster Event *</label>
            <select value={form.disasterId} onChange={(e) => set('disasterId', e.target.value)} className="input-field">
              {store.disasters.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <PhotoUploader photos={photos} onChange={setPhotos} multiple label="Photographs (Multiple supported)" />

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clothing Description *</label>
            <input
              required
              value={form.clothingDescription}
              onChange={(e) => set('clothingDescription', e.target.value)}
              className="input-field"
              placeholder="Colour, shirt/saree type, footwear, watch"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hair Description</label>
            <input value={form.hairDescription} onChange={(e) => set('hairDescription', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Eye Description</label>
            <input value={form.eyeDescription} onChange={(e) => set('eyeDescription', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tattoos</label>
            <input value={form.tattoos} onChange={(e) => set('tattoos', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Scars</label>
            <input value={form.scars} onChange={(e) => set('scars', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Birthmarks</label>
            <input value={form.birthmarks} onChange={(e) => set('birthmarks', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Other Distinguishing Characteristics</label>
            <input
              value={form.distinguishingMarks}
              onChange={(e) => set('distinguishingMarks', e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reporter Name *</label>
            <input required value={form.reporterName} onChange={(e) => set('reporterName', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Private Phone *</label>
            <input required value={form.reporterPhone} onChange={(e) => set('reporterPhone', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Private Email</label>
            <input type="email" value={form.reporterEmail} onChange={(e) => set('reporterEmail', e.target.value)} className="input-field" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Information</label>
          <textarea rows={3} value={form.additionalInfo} onChange={(e) => set('additionalInfo', e.target.value)} className="input-field" />
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/missing')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting & Scanning...' : 'Submit Missing Person Report'}
          </button>
        </div>
      </form>
    </div>
  );
};
