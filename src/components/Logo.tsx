import React from 'react';

export const ResqnetLogo: React.FC<{ compact?: boolean; light?: boolean }> = ({
  compact = false,
  light = true
}) => (
  <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
    <span className="relative inline-flex items-center justify-center w-9 h-9 shrink-0">
      <span
        aria-hidden="true"
        className="sunlight-logo-aura absolute inset-0 rounded-full bg-gradient-to-tr from-orange-500/45 via-amber-400/35 to-yellow-300/30 blur-[5px]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        className="sunlight-logo-rays absolute -inset-0.5 w-10 h-10 pointer-events-none"
        fill="none"
      >
        <circle
          cx="22"
          cy="22"
          r="19.5"
          stroke={light ? '#FDBA74' : '#EA580C'}
          strokeOpacity="0.45"
          strokeWidth="1.25"
          strokeDasharray="2.5 4.5"
          strokeLinecap="round"
        />
      </svg>
      <svg
        width="32"
        height="32"
        viewBox="0 0 40 40"
        fill="none"
        aria-label="SUNLIGHT Mark"
        className="sunlight-logo-float relative z-10 drop-shadow-sm"
      >
        <path
          d="M20 3C11.716 3 5 9.716 5 18C5 28.5 20 38 20 38C20 38 35 28.5 35 18C35 9.716 28.284 3 20 3Z"
          fill="#EA580C"
        />
        <circle cx="20" cy="17.5" r="9.5" fill="#0B1526" />
        <path d="M20 11.5V23.5M14 17.5H26" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="14.5" cy="12" r="2" fill="#FDBA74" />
        <circle cx="25.5" cy="12" r="2" fill="#FDBA74" />
      </svg>
    </span>
    {!compact && (
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
        SUN<span className="text-orange-500">LIGHT</span>
      </span>
    )}
  </span>
);
