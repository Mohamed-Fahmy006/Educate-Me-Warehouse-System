'use client';

import React from 'react';
import { MapPin } from 'lucide-react';

const BRANCH_STYLES: Record<string, { dot: string; text: string; bg: string }> = {
  ASW: {
    dot: 'bg-[#48F5C4]',
    text: 'text-[#48F5C4]',
    bg: 'bg-[#344861]/70 border-white/[0.08]',
  },
  'CAI-MD': {
    dot: 'bg-sky-400',
    text: 'text-sky-300',
    bg: 'bg-[#344861]/70 border-white/[0.08]',
  },
  DMT: {
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    bg: 'bg-[#344861]/70 border-white/[0.08]',
  },
  ALL: {
    dot: 'bg-[#48F5C4]',
    text: 'text-[#F1F5F9]',
    bg: 'bg-[#344861]/70 border-white/[0.08]',
  },
};

export function BranchPill({
  code,
  label,
  compact = false,
}: {
  code: string;
  label?: string;
  compact?: boolean;
}) {
  const style = BRANCH_STYLES[code] ?? BRANCH_STYLES.ALL;

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${style.bg} ${style.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      {!compact && <MapPin className="w-3 h-3 opacity-80 shrink-0" strokeWidth={1.5} />}
      <span>{code}</span>
      {label && !compact && <span className="text-[#CBD5E1] font-normal">· {label}</span>}
    </span>
  );
}
