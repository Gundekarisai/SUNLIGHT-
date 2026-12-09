import React, { useEffect, useState } from 'react';
import { Lock, Plus, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoBadge, PhotoUploader, StatusBadge } from '../components/UiPrimitives';

export const SecureRecoveryPage: React.FC = () => {
  const { store, isAuthorizedResponder, logRestrictedAccess, createRestrictedCase, navigate } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [privatePhotos, setPrivatePhotos] = useState<string[]>([]);
  const [form, setForm] = useState({
    approximateAgeRange: '',
    approximateHeight: '',
    gender: 'Unknown' as 'Male' | 'Female' | 'Unknown',
    clothing: '',
    tattoos: '',
    scars: '',
    birthmarks: '',
    distinguishingCharacteristics: '',
    locationDiscovered: '',
    dateDiscovered: new Date().toISOString().slice(0, 10),
    authorityHandling: '',
    verificationStatus: 'Pending Forensic Review' as const,
    disasterId: store.disasters[0]?.id || ''
  });

  useEffect(() => {
    if (isAuthorizedResponder) {
      logRestrictedAccess('RESTRICTED_REGISTRY_VIEW');
    }
  }, [isAuthorizedResponder]);

  if (!isAuthorizedResponder) {
    return (
      <div className="max-w-xl mx-auto command-card p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-red-600" />
        <h1 className="mt-3 text-xl font-extrabold text-slate-900">Restricted Authority Access Only</h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Unidentified deceased recovery records are strictly isolated. Ordinary public accounts and unverified
          volunteers cannot browse this registry or view private evidence photographs.
        </p>
        <button type="button" onClick={() => navigate('/login')} className="mt-5 btn-primary">
          Sign In with Verified Responder Account
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRestrictedCase({
      ...form,
      privatePhotoRef: privatePhotos[0] || 'restricted-recovery/private-vault-record.jpg'
    });
    setShowForm(false);
    setPrivatePhotos([]);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-red-950 text-white p-5 border border-red-800 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-red-300 text-xs font-semibold">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Confidential Authority Vault · Access Audited · Non-Biometric Only
          </div>
          <h1 className="text-xl font-extrabold mt-1">Secure Unidentified Recovery Cases</h1>
          <p className="text-xs text-red-200 mt-1 leading-relaxed">
            No facial recognition is used and private photographs are never exposed via public URLs. Physical attribute
            matches require formal forensic review before family notification.
          </p>
        </div>
        <button type="button" onClick={() => setShowForm((s) => !s)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Log Restricted Case
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="command-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">New Confidential Recovery Record</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Approx. Age Range (e.g. 60-70)"
              value={form.approximateAgeRange}
              onChange={(e) => setForm({ ...form, approximateAgeRange: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="Approx. Height (e.g. 160 cm)"
              value={form.approximateHeight}
              onChange={(e) => setForm({ ...form, approximateHeight: e.target.value })}
              className="input-field"
            />
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as any })}
              className="input-field"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Unknown">Unknown</option>
            </select>
            <input
              required
              placeholder="Clothing"
              value={form.clothing}
              onChange={(e) => setForm({ ...form, clothing: e.target.value })}
              className="input-field sm:col-span-2"
            />
            <input
              type="date"
              required
              value={form.dateDiscovered}
              onChange={(e) => setForm({ ...form, dateDiscovered: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="Tattoos"
              value={form.tattoos}
              onChange={(e) => setForm({ ...form, tattoos: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="Scars"
              value={form.scars}
              onChange={(e) => setForm({ ...form, scars: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="Birthmarks"
              value={form.birthmarks}
              onChange={(e) => setForm({ ...form, birthmarks: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="Location Discovered (Restricted)"
              value={form.locationDiscovered}
              onChange={(e) => setForm({ ...form, locationDiscovered: e.target.value })}
              className="input-field sm:col-span-2"
            />
            <input
              required
              placeholder="Handling Authority / Unit"
              value={form.authorityHandling}
              onChange={(e) => setForm({ ...form, authorityHandling: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="Other Distinguishing Characteristics"
              value={form.distinguishingCharacteristics}
              onChange={(e) => setForm({ ...form, distinguishingCharacteristics: e.target.value })}
              className="input-field sm:col-span-3"
            />
          </div>
          <PhotoUploader
            photos={privatePhotos}
            onChange={setPrivatePhotos}
            multiple={false}
            folder="restricted-recovery"
            label="Private Evidence Photo (Private Storage Path Only)"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Confidential Record
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4">
        {store.restrictedRecoveryCases.map((rc) => (
          <div key={rc.id} className="command-card p-5 border-red-200 bg-red-50/20">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{rc.caseId}</span>
                  <DemoBadge isDemo={rc.isDemo} />
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Age Range: {rc.approximateAgeRange} · Height: {rc.approximateHeight} · Gender: {rc.gender} ·{' '}
                  {rc.authorityHandling}
                </p>
              </div>
              <StatusBadge status={rc.verificationStatus} />
            </div>
            <div className="mt-3 grid sm:grid-cols-2 gap-2 text-xs text-slate-700">
              <p>
                <strong>Clothing:</strong> {rc.clothing}
              </p>
              <p>
                <strong>Discovered:</strong> {rc.locationDiscovered} ({rc.dateDiscovered})
              </p>
              <p>
                <strong>Marks / Tattoos / Scars:</strong>{' '}
                {[rc.tattoos, rc.scars, rc.birthmarks, rc.distinguishingCharacteristics].filter(Boolean).join('; ')}
              </p>
              <p>
                <strong>Private Storage Ref:</strong>{' '}
                <span className="font-mono text-red-700">{rc.privatePhotoRef} (Restricted)</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
