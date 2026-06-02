import * as React from 'react';

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="arbdux_g" x1="10" y1="54" x2="56" y2="10" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7C3AED" />
          <stop offset="0.55" stopColor="#6366F1" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
        <radialGradient id="arbdux_r" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(20 20) rotate(45) scale(42)">
          <stop stopColor="white" stopOpacity="0.35" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <filter id="arbdux_s" x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.6" result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8"
            result="glow"
          />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer ring */}
      <path
        d="M32 7.5c13.53 0 24.5 10.97 24.5 24.5S45.53 56.5 32 56.5 7.5 45.53 7.5 32 18.47 7.5 32 7.5Z"
        stroke="url(#arbdux_g)"
        strokeWidth="5"
        filter="url(#arbdux_s)"
      />

      {/* Swap arcs */}
      <path
        d="M21 26c2.5-6.2 8.5-10.5 15.6-10.5 5.4 0 10.2 2.5 13.3 6.4"
        stroke="url(#arbdux_g)"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d="M43 38c-2.5 6.2-8.5 10.5-15.6 10.5-5.4 0-10.2-2.5-13.3-6.4"
        stroke="url(#arbdux_g)"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.95"
      />

      {/* Arrow heads */}
      <path d="M49.7 23.1 51.8 18.2l-5 .9" stroke="url(#arbdux_g)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.3 40.9 12.2 45.8l5-.9" stroke="url(#arbdux_g)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Highlight */}
      <path
        d="M14 32c0-10 8-18 18-18"
        stroke="url(#arbdux_r)"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
}

