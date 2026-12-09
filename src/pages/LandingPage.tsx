import React, { useState } from 'react';
import {
  ArrowRight,
  Car,
  Lock,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { DemoBadge } from '../components/UiPrimitives';

export const LandingPage: React.FC = () => {
  const { navigate, store, language, loginDemoAccount } = useApp();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const reunitedCount = store.missingPersons.filter((m) => m.status === 'Reunited').length;

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-navy-900 text-white py-14 sm:py-20 border-b border-navy-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-orange-400">
                Centralized Disaster Recovery & Reunification Platform
              </p>
              <h1
                className="mt-3 font-extrabold tracking-tight leading-tight text-white max-w-2xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                {t(language, 'tagline')}
              </h1>
              <p className="mt-4 text-base text-slate-300 max-w-xl leading-relaxed">
                SUNLIGHT connects families, field volunteers, hospitals, and verified emergency responders during
                floods, earthquakes, cyclones, and major disasters—prioritizing human life while also recovering
                lost vehicles, documents, and belongings.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/report-missing')}
                  className="btn-primary !px-6 !py-3 text-base"
                >
                  {t(language, 'emergencyReport')}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/report-found')}
                  className="btn-secondary !bg-navy-800 !text-white !border-navy-700 hover:!bg-navy-700 !px-5 !py-3 text-base"
                >
                  {t(language, 'reportFound')}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/search')}
                  className="btn-secondary !bg-transparent !text-slate-200 !border-slate-600 hover:!bg-navy-800 !px-5 !py-3 text-base"
                >
                  <Search className="h-4 w-4" />
                  {t(language, 'unifiedSearch')}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full rounded-xl overflow-hidden border border-navy-700 bg-navy-800">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/resqnet_command_hero_1796797447399.jpg"
                    alt="Emergency operations command center coordinating disaster response"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-navy-800">
                    <ShieldCheck className="h-10 w-10 text-orange-400" />
                    <p className="mt-2 text-sm font-semibold text-slate-200">
                      SUNLIGHT Operations Command Center
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-orange-300">
                      Instant Evaluation Sandbox · <DemoBadge isDemo />
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5">
                      Explore Family & Responder Workflows
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => loginDemoAccount('demo-public-1')}
                      className="btn-secondary !bg-navy-900/90 !text-white !border-slate-600 !py-1.5 !px-3 text-xs"
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-orange-400" />
                      Demo: Family
                    </button>
                    <button
                      type="button"
                      onClick={() => loginDemoAccount('demo-responder-1')}
                      className="btn-secondary !bg-navy-900/90 !text-white !border-slate-600 !py-1.5 !px-3 text-xs"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Demo: Responder
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Command Metrics Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
            {[
              { label: 'Missing Reports', value: store.missingPersons.length, cls: 'text-white' },
              { label: 'Found / Rescued', value: store.foundPersons.length, cls: 'text-emerald-400' },
              { label: 'Candidate Matches', value: store.potentialMatches.length, cls: 'text-orange-400' },
              { label: 'Reunited Cases', value: reunitedCount, cls: 'text-sky-400' }
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-navy-800/80 border border-navy-700 px-5 py-4">
                <p className="text-xs text-slate-400">{stat.label}</p>
                <p className={`mt-1 text-2xl font-extrabold tabular-nums ${stat.cls}`}>{stat.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14 space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-extrabold text-slate-900">Core Recovery Modules</h2>
          <p className="mt-1 text-sm text-slate-600">
            Designed for stressed families on mobile networks and verified disaster authorities in command centers.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              num: '01.',
              icon: Users,
              title: 'Missing & Rescued Registry',
              desc: 'Detailed physical descriptors, shelter intake, and isolated private contact storage.',
              path: '/missing'
            },
            {
              num: '02.',
              icon: Sparkles,
              title: 'Intelligent Matching Engine',
              desc: 'Weighted fuzzy scoring across age, clothing, marks & location—never auto-confirming ID.',
              path: '/matching'
            },
            {
              num: '03.',
              icon: Car,
              title: 'Vehicles & Belongings',
              desc: 'Exact and partial plate search (e.g., AP09XY4821) plus optional AI image descriptors.',
              path: '/assets'
            },
            {
              num: '04.',
              icon: Lock,
              title: 'Restricted Recovery Vault',
              desc: 'Dignity-first unidentified deceased records strictly locked to verified authorities with audit logs.',
              path: '/restricted-recovery'
            }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => navigate(item.path)}
                className="command-card p-5 text-left hover:border-orange-400 transition group"
              >
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-3">
                  <span>{item.num}</span>
                  <Icon className="h-5 w-5 text-orange-600" />
                </div>
                <h3 className="font-bold text-slate-900 group-hover:text-orange-700">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
