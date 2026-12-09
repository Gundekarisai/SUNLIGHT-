import React from 'react';
import { Globe, RotateCcw, Wifi } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types';

export const SettingsPage: React.FC = () => {
  const { language, setLanguage, lowBandwidth, setLowBandwidth, resetDemoWorkspace, askConfirm } = useApp();

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Platform Settings & Accessibility</h1>
        <p className="text-sm text-slate-500">Language preferences, low-bandwidth optimization, and sandbox controls.</p>
      </div>

      <div className="command-card p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Globe className="h-5 w-5 text-orange-600 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Interface Language</h2>
              <p className="text-xs text-slate-500">Simple, stress-friendly labels in English, Telugu, and Hindi.</p>
            </div>
          </div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="input-field !w-40"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు (Telugu)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Wifi className="h-5 w-5 text-emerald-600 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Low-Bandwidth Field Mode</h2>
              <p className="text-xs text-slate-500">
                Aggressively compresses uploaded photographs before transmission in weak disaster networks.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={lowBandwidth}
            onChange={(e) => setLowBandwidth(e.target.checked)}
            className="h-5 w-5 accent-orange-600"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <RotateCcw className="h-5 w-5 text-slate-600 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Reset Demonstration Data</h2>
              <p className="text-xs text-slate-500">Restore sample flood, missing-person, and motorcycle scenarios.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              askConfirm(
                'Restore Demo Dataset?',
                'This resets local demo records to their initial hackathon state.',
                resetDemoWorkspace
              )
            }
            className="btn-secondary text-xs"
          >
            Reset Demo
          </button>
        </div>
      </div>
    </div>
  );
};
