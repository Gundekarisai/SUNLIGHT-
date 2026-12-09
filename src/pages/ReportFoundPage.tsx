import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { PhotoUploader } from '../components/UiPrimitives';

export const ReportFoundPage: React.FC = () => {
  const { store, createFoundReport, navigate, user } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [unidentified, setUnidentified] = useState(false);
  const [photoConsent, setPhotoConsent] = useState(true);
  const [form, setForm] = useState({
    approximateName: '',
    approximateAge: '',
    gender: 'Unknown' as 'Male' | 'Female' | 'Other' | 'Unknown',
    currentLocation: '',
    rescueLocation: '',
    foundDateTime: new Date().toISOString().slice(0, 16),
    clothing: '',
    distinguishingMarks: '',
    condition: 'Stable' as 'Stable' | 'Injured - Minor' | 'Critical Care' | 'Shock / Disoriented',
    hospitalOrShelter: '',
    responderInfo: user?.name || '',
    disasterId: store.disasters[0]?.id || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createFoundReport({
        ...form,
        approximateName: unidentified ? 'Unidentified Person' : form.approximateName || 'Unidentified Person',
        unidentified,
        approximateAge: Number(form.approximateAge) || 30,
        photo: photos[0] || '',
        photoConsent
      });
      navigate('/found');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Report a Found / Rescued Person</h1>
        <p className="text-sm text-slate-500">Use this form for living survivors found in shelters, camps, or hospitals.</p>
      </div>

      <form onSubmit={handleSubmit} className="command-card p-6 space-y-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-orange-800 bg-orange-50 p-3 rounded-lg border border-orange-200">
          <input type="checkbox" checked={unidentified} onChange={(e) => setUnidentified(e.target.checked)} />
          Person is currently unidentified or unable to state their name
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          {!unidentified && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Approximate Name</label>
              <input
                value={form.approximateName}
                onChange={(e) => setForm({ ...form, approximateName: e.target.value })}
                className="input-field"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Approximate Age *</label>
            <input
              type="number"
              required
              value={form.approximateAge}
              onChange={(e) => setForm({ ...form, approximateAge: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as any })}
              className="input-field"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Unknown">Unknown</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Condition *</label>
            <select
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value as any })}
              className="input-field"
            >
              <option value="Stable">Stable</option>
              <option value="Injured - Minor">Injured - Minor</option>
              <option value="Critical Care">Critical Care</option>
              <option value="Shock / Disoriented">Shock / Disoriented</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital or Relief Shelter *</label>
            <input
              required
              value={form.hospitalOrShelter}
              onChange={(e) => setForm({ ...form, hospitalOrShelter: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rescue Location *</label>
            <input
              required
              value={form.rescueLocation}
              onChange={(e) => setForm({ ...form, rescueLocation: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Location *</label>
            <input
              required
              value={form.currentLocation}
              onChange={(e) => setForm({ ...form, currentLocation: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date & Time Found *</label>
            <input
              type="datetime-local"
              required
              value={form.foundDateTime}
              onChange={(e) => setForm({ ...form, foundDateTime: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clothing Description *</label>
            <input
              required
              value={form.clothing}
              onChange={(e) => setForm({ ...form, clothing: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Distinguishing Marks</label>
            <input
              value={form.distinguishingMarks}
              onChange={(e) => setForm({ ...form, distinguishingMarks: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Disaster Event</label>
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Responder / Volunteer Info</label>
            <input
              value={form.responderInfo}
              onChange={(e) => setForm({ ...form, responderInfo: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <PhotoUploader
          photos={photos}
          onChange={setPhotos}
          multiple={false}
          label="Survivor Photograph (Only with consent)"
        />
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={photoConsent} onChange={(e) => setPhotoConsent(e.target.checked)} />
          Consent obtained from survivor/guardian or authorized medical officer
        </label>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => navigate('/found')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting...' : 'Submit Found Report'}
          </button>
        </div>
      </form>
    </div>
  );
};
