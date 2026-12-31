import React from 'react';

export type CharacterKind = 'missionary' | 'cannibal';

interface CharacterTokenProps {
  kind: CharacterKind;
  index: number;
  location: 'left' | 'right' | 'boat';
  disabled?: boolean;
  onClick?: () => void;
  size?: 'md' | 'sm';
  highlighted?: boolean;
}

export const CharacterToken: React.FC<CharacterTokenProps> = ({
  kind,
  index,
  location,
  disabled = false,
  onClick,
  size = 'md',
  highlighted = false,
}) => {
  const isMissionary = kind === 'missionary';
  const label = isMissionary
    ? `Missionary ${index + 1} on ${location === 'boat' ? 'boat' : `${location} bank`}`
    : `Cannibal ${index + 1} on ${location === 'boat' ? 'boat' : `${location} bank`}`;
  const actionHint =
    location === 'boat' ? 'Click to disembark' : disabled ? 'Unavailable' : 'Click to board boat';

  const dimClass =
    size === 'sm' ? 'w-8 h-12 sm:w-9 sm:h-[52px] shrink-0' : 'w-11 h-14 sm:w-12 sm:h-16 shrink-0';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`${label}. ${actionHint}`}
      title={`${label} — ${actionHint}`}
      className={`group relative flex flex-col items-center justify-end ${dimClass} rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        isMissionary
          ? 'focus-visible:ring-[#3730A3]'
          : 'focus-visible:ring-[#B45309]'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-75'
          : 'cursor-pointer hover:-translate-y-1 active:translate-y-0'
      } ${
        highlighted ? 'ring-2 ring-[#0E7490] bg-white/75 shadow-sm' : 'hover:bg-white/60'
      }`}
    >
      <svg
        viewBox="0 0 48 60"
        className="w-full h-full drop-shadow-[0_2px_3px_rgba(15,23,42,0.14)]"
        aria-hidden="true"
      >
        {isMissionary ? (
          <g>
            {/* Soft shadow */}
            <ellipse cx="24" cy="54" rx="13" ry="3.2" fill="#0F172A" opacity="0.16" />
            {/* Indigo robe / scholar coat */}
            <path
              d="M12 52 C12 37, 15 27, 24 27 C33 27, 36 37, 36 52 Z"
              fill="#3730A3"
              stroke="#1E1B4B"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Crisp white collar */}
            <path d="M18.5 28 L24 33 L29.5 28" fill="#EEF2FF" stroke="#1E1B4B" strokeWidth="1.1" />
            {/* Book emblem */}
            <rect
              x="19"
              y="37"
              width="10"
              height="8"
              rx="1.5"
              fill="#E0E7FF"
              stroke="#1E1B4B"
              strokeWidth="1.2"
            />
            <line x1="24" y1="37" x2="24" y2="45" stroke="#3730A3" strokeWidth="1.2" />
            {/* Head */}
            <circle cx="24" cy="18" r="8.2" fill="#FDE6C4" stroke="#1E1B4B" strokeWidth="1.5" />
            {/* Hat brim */}
            <path
              d="M11 13.5 C16 11.5, 32 11.5, 37 13.5"
              stroke="#1E1B4B"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Hat crown */}
            <path
              d="M16.5 12.5 L18 5.5 C19.5 4.2, 28.5 4.2, 30 5.5 L31.5 12.5 Z"
              fill="#312E81"
              stroke="#1E1B4B"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Hat band */}
            <rect x="17" y="9.5" width="14" height="2.4" fill="#A5B4FC" />
            {/* Minimal calm face */}
            <circle cx="21" cy="18" r="1.1" fill="#1E1B4B" />
            <circle cx="27" cy="18" r="1.1" fill="#1E1B4B" />
            <path d="M21.5 21.8 Q24 23.4 26.5 21.8" fill="none" stroke="#1E1B4B" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            {/* Soft shadow */}
            <ellipse cx="24" cy="54" rx="13" ry="3.2" fill="#0F172A" opacity="0.16" />
            {/* Terracotta / Ochre tunic */}
            <path
              d="M11.5 52 L14.5 29 C15.5 27, 32.5 27, 33.5 29 L36.5 52 Z"
              fill="#C2410C"
              stroke="#7C2D12"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Geometric chevron sash */}
            <path
              d="M13.5 39 L20 34 L24 38.5 L28 34 L34.5 39"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Distinct wooden shield / crest diamond */}
            <polygon
              points="24,41 29.5,45.5 24,50 18.5,45.5"
              fill="#FEF3C7"
              stroke="#7C2D12"
              strokeWidth="1.3"
            />
            {/* Head */}
            <circle cx="24" cy="18" r="8.2" fill="#E8B892" stroke="#7C2D12" strokeWidth="1.5" />
            {/* Woven headband */}
            <rect
              x="15.5"
              y="11"
              width="17"
              height="4.4"
              rx="1.5"
              fill="#B45309"
              stroke="#7C2D12"
              strokeWidth="1.3"
            />
            {/* Distinct twin crown plumes */}
            <path
              d="M20 11 C17.5 6.5, 19 3.5, 22 4.8 C22.5 7, 22 9.5, 21.5 11"
              fill="#D97706"
              stroke="#7C2D12"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M26 11 C25.5 7.5, 27 3.8, 30 5.2 C31 7.6, 29.2 9.8, 27.8 11"
              fill="#F59E0B"
              stroke="#7C2D12"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Expressive face */}
            <circle cx="21" cy="18.2" r="1.15" fill="#431407" />
            <circle cx="27" cy="18.2" r="1.15" fill="#431407" />
            <path d="M21 22 L27 22" stroke="#431407" strokeWidth="1.25" strokeLinecap="round" />
          </g>
        )}
      </svg>

      {/* High-contrast accessible letter chip directly integrated on base */}
      <span
        className={`absolute -bottom-0.5 right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-md border font-mono text-[10px] font-semibold leading-none ${
          isMissionary
            ? 'border-[#3730A3]/30 bg-[#EEF2FF] text-[#312E81]'
            : 'border-[#B45309]/35 bg-[#FEF3C7] text-[#7C2D12]'
        }`}
      >
        {isMissionary ? 'M' : 'C'}
      </span>
    </button>
  );
};
