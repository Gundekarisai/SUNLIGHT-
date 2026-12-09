import React from 'react';

export const ResqnetLogo: React.FC<{ compact?: boolean; light?: boolean }> = ({
  compact = false,
  light = true
}) => (
  <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
    <svg width="32" height="32" viewBox="0 0 40 40" fill="none" aria-label="SUNLIGHT Mark">
      <path
        d="M20 3C11.716 3 5 9.716 5 18C5 28.5 20 38 20 38C20 38 35 28.5 35 18C35 9.716 28.284 3 20 3Z"
        fill="#EA580C"
      />
      <circle cx="20" cy="17.5" r="9.5" fill="#0B1526" />
      <path d="M20 11.5V23.5M14 17.5H26" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="14.5" cy="12" r="2" fill="#FDBA74" />
      <circle cx="25.5" cy="12" r="2" fill="#FDBA74" />
    </svg>
    {!compact && (
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
        SUN<span className="text-orange-500">LIGHT</span>
      </span>
    )}
  </span>
);
