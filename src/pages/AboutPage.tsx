import React from 'react';
import { HeartHandshake, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="command-card p-8 bg-navy-900 text-white border-navy-800">
        <h1 className="text-3xl font-extrabold">About SUNLIGHT</h1>
        <p className="mt-2 text-orange-400 font-semibold">Every Missing Person Deserves to Be Found.</p>
        <p className="mt-4 text-sm text-slate-300 leading-relaxed max-w-2xl">
          SUNLIGHT unifies fragmented shelter sheets, hospital intake lists, citizen reports, and asset recovery logs
          into one privacy-first emergency response command center. Human life is always the highest priority.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {[
          {
            icon: HeartHandshake,
            title: 'Human-Centered Design',
            body: 'Large accessible actions, Telugu/Hindi/English support, and low-bandwidth image compression built for families under distress.'
          },
          {
            icon: Lock,
            title: 'Strict Privacy & Dignity',
            body: 'Reporter contacts are isolated from public queries, and unidentified deceased records are accessible only to verified authorities with audit logs.'
          },
          {
            icon: Sparkles,
            title: 'Explainable Matching Without Biometrics',
            body: 'Weighted fuzzy scoring compares age, clothing, marks, locations, and plates while keeping human verification mandatory.'
          },
          {
            icon: ShieldCheck,
            title: 'Resilient Architecture',
            body: 'Core search and matching operate reliably with a deterministic rule-based engine even when external AI quotas are unavailable.'
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="command-card p-5">
              <Icon className="h-6 w-6 text-orange-600 mb-2.5" />
              <h2 className="font-bold text-slate-900">{card.title}</h2>
              <p className="mt-1.5 text-sm text-slate-600">{card.body}</p>
            </div>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button type="button" onClick={() => navigate('/dashboard')} className="btn-primary">
          Open Command Dashboard
        </button>
      </div>
    </div>
  );
};
