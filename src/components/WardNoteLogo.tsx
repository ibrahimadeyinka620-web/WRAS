import { useState } from 'react';

interface WardNoteLogoProps {
  /** Pixel dimension preset or exact custom size */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<WardNoteLogoProps['size']>, string> = {
  sm: 'w-7 h-7 rounded-[7px]',
  md: 'w-9 h-9 rounded-[9px]',
  lg: 'w-12 h-12 rounded-[12px]',
  xl: 'w-16 h-16 rounded-[16px]',
};

/**
 * Unified WardNote brand emblem matching the browser tab icon:
 * deep petrol-teal rounded square with the white stethoscope,
 * heartbeat pulse, and checkmark symbol.
 */
export function WardNoteLogo({ size = 'md', className = '' }: WardNoteLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden bg-[#04546E] shrink-0 shadow-xs ring-1 ring-black/5 ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {!imgFailed ? (
        <img
          src="/wardnote-logo.jpg"
          alt=""
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-[1.26] select-none pointer-events-none"
          draggable={false}
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="w-3/4 h-3/4 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 14c-6 0-7 7-5 15 2 9 8 15 15 15s13-6 15-15" />
          <path d="M16 26h8l4-8 6 16 4-8" />
          <path d="M37 25l5 5 11-12" />
          <circle cx="32" cy="52" r="5" />
          <path d="M32 44v3" />
        </svg>
      )}
    </span>
  );
}
