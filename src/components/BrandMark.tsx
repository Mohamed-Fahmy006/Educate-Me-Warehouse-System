import React from 'react';

/**
 * Minimal custom SVG brand mark matching the official Educate Me Foundation emblem.
 */
export function EducateMeMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M15.5 4C11.2 4 8.5 7 8.5 10.5C8.5 12.2 9.2 13.7 10.3 14.8C7.2 16 5.5 18.8 5.5 22C5.5 26.8 9.4 31 15.5 31"
        stroke="#0095DA"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M24.5 4C28.8 4 31.5 7 31.5 10.5C31.5 12.2 30.8 13.7 29.7 14.8C32.8 16 34.5 18.8 34.5 22C34.5 26.8 30.6 31 24.5 31"
        stroke="#4BA847"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
