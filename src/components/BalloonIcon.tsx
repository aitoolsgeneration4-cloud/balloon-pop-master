import React from 'react';
import { BalloonColor, BalloonPalette, BalloonThemeId, getActiveBalloonPalette } from '../game/types';

interface BalloonIconProps {
  variant: BalloonColor | 'golden' | 'bomb';
  theme?: BalloonThemeId;
  customPalette?: BalloonPalette;
  className?: string;
}

const GOLDEN_PALETTE = {
  highlight: '#FFFFFF',
  main: '#F59E0B',
  deep: '#92400E',
  knot: '#B45309',
};

export const BalloonIcon: React.FC<BalloonIconProps> = ({
  variant,
  theme = 'classic',
  customPalette,
  className = 'w-10 h-12',
}) => {
  const gradId = `bicon-${variant}-${theme}`;

  if (variant === 'bomb') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="35%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="35%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <path d="M32 16 Q36 7 45 9" stroke="#78350F" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <polygon points="46,3 48,8 53,9 48,11 46,16 44,11 39,9 44,8" fill="#FDE047" stroke="#EF4444" strokeWidth="1" />
        <rect x="26" y="13" width="12" height="7" rx="2" fill="#475569" />
        <circle cx="32" cy="38" r="20" fill={`url(#${gradId})`} stroke="#F87171" strokeWidth="2" />
        <ellipse cx="24" cy="30" rx="5.5" ry="3.2" transform="rotate(-30 24 30)" fill="rgba(255,255,255,0.38)" />
        <path d="M25 32 L39 46 M39 32 L25 46" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  const c =
    variant === 'golden'
      ? GOLDEN_PALETTE
      : customPalette ?? getActiveBalloonPalette(theme, variant);

  return (
    <svg viewBox="0 0 64 80" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="76%">
          <stop offset="0%" stopColor={c.highlight} />
          <stop offset="32%" stopColor={c.main} />
          <stop offset="100%" stopColor={c.deep} />
        </radialGradient>
      </defs>
      <path d="M32 60 Q28 69 35 78" stroke={c.deep} strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.65" />
      <polygon points="32,54 27,61 37,61" fill={c.knot} />
      <ellipse
        cx="32"
        cy="30"
        rx="22"
        ry="26"
        fill={`url(#${gradId})`}
        stroke={variant === 'golden' ? '#FEF9C3' : 'rgba(255,255,255,0.35)'}
        strokeWidth="1.5"
      />
      <ellipse cx="23" cy="19" rx="5.5" ry="8.5" transform="rotate(-24 23 19)" fill="rgba(255,255,255,0.58)" />
      {variant === 'golden' && (
        <polygon
          points="32,19 35,26 42,27 37,32 38,39 32,35 26,39 27,32 22,27 29,26"
          fill="#FFFBEB"
          stroke="#B45309"
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
};
