import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ImagePlus,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import { uploadReportImage } from '../services/dataService';

export const DemoBadge: React.FC<{ isDemo?: boolean }> = ({ isDemo }) =>
  isDemo ? (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-amber-700">
      [DEMO / SIMULATED]
    </span>
  ) : null;

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toLowerCase();
  let cls = 'text-slate-700';
  let Icon = Clock;
  if (s.includes('missing') || s.includes('critical') || s.includes('open')) {
    cls = 'text-red-700';
    Icon = AlertCircle;
  } else if (
    s.includes('potential') ||
    s.includes('pending') ||
    s.includes('verification') ||
    s.includes('progress')
  ) {
    cls = 'text-amber-700';
    Icon = AlertTriangle;
  } else if (
    s.includes('reunited') ||
    s.includes('verified') ||
    s.includes('located') ||
    s.includes('returned') ||
    s.includes('completed') ||
    s.includes('strong') ||
    s.includes('active')
  ) {
    cls = 'text-emerald-700';
    Icon = CheckCircle2;
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accent?: 'orange' | 'red' | 'green' | 'navy';
  subtext?: string;
}> = ({ label, value, icon, accent = 'navy', subtext }) => {
  const iconCls =
    accent === 'orange'
      ? 'bg-orange-50 text-orange-600'
      : accent === 'red'
      ? 'bg-red-50 text-red-600'
      : accent === 'green'
      ? 'bg-emerald-50 text-emerald-600'
      : 'bg-slate-100 text-navy-800';
  return (
    <div className="command-card p-4 flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{value}</p>
        {subtext && <p className="mt-0.5 text-xs text-slate-500">{subtext}</p>}
      </div>
      <div className={`rounded-lg p-2.5 ${iconCls}`}>{icon}</div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="command-card p-10 text-center">
    <AlertTriangle className="mx-auto h-9 w-9 text-slate-400" />
    <h3 className="mt-3 text-base font-bold text-slate-900">{title}</h3>
    <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-24 rounded-xl bg-slate-200/70" />
    ))}
  </div>
);

export const SimpleBarChart: React.FC<{
  title: string;
  items: { label: string; value: number; color: string }[];
}> = ({ title, items }) => {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="command-card p-5">
      <h3 className="text-sm font-bold text-slate-900 mb-4">{title}</h3>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
              <span>{item.label}</span>
              <span className="font-bold text-slate-900 tabular-nums">{item.value}</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${item.color}`}
                style={{ width: `${Math.round((item.value / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PhotoUploader: React.FC<{
  photos: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  folder?: 'public-reports' | 'restricted-recovery';
  label?: string;
}> = ({
  photos,
  onChange,
  multiple = true,
  folder = 'public-reports',
  label = 'Upload Photographs (Auto-compressed for low bandwidth)'
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setUploadError('');
    setUploading(true);
    try {
      const urls = await Promise.all(files.map((f) => uploadReportImage(f, folder)));
      onChange(multiple ? [...photos, ...urls] : [urls[0]]);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload image(s)');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100">
          <ImagePlus className="h-4 w-4 text-orange-600" />
          <span>{uploading ? 'Compressing & uploading...' : 'Select Image(s)'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} className="hidden" onChange={handleFiles} />
        </label>
        {photos.map((src, idx) => (
          <div
            key={idx}
            className="relative h-16 w-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center"
          >
            {src.startsWith('restricted-recovery/') ? (
              <ShieldAlert className="h-6 w-6 text-red-600" />
            ) : (
              <img src={src} alt="Uploaded preview" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            )}
            <button
              type="button"
              onClick={() => onChange(photos.filter((_, i) => i !== idx))}
              className="absolute top-0.5 right-0.5 rounded bg-black/75 p-0.5 text-white hover:bg-red-600"
              aria-label="Remove image"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
      {uploadError && <p className="mt-1.5 text-xs font-semibold text-red-600">{uploadError}</p>}
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 border border-slate-200 shadow-xl">
        <div className="flex items-center gap-2 text-orange-600 font-bold text-base">
          <CheckCircle2 className="h-5 w-5" />
          <span>{title}</span>
        </div>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className="btn-primary"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};
