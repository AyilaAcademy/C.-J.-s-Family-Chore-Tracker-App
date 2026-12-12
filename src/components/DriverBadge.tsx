import React from 'react';
import { Profile } from '../types';

interface DriverBadgeProps {
  profile?: Profile | { name: string; id: string; role?: string; avatar?: string; color?: string };
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
  className?: string;
}

export const DriverBadge: React.FC<DriverBadgeProps> = ({
  profile,
  size = 'md',
  showLabel = false,
  className = '',
}) => {
  const name = profile?.name || 'Driver';
  const isCj = profile?.id === 'profile_cj' || name.toLowerCase().includes('c. j') || name.toLowerCase().includes('cj');
  const isKk = profile?.id === 'profile_kk' || name.toLowerCase().includes('k. k') || name.toLowerCase().includes('kk');
  const isEva = profile?.id === 'profile_eva' || name.toLowerCase().includes('eva');
  const isMom = profile?.role === 'parent' || profile?.id === 'profile_mom' || name.toLowerCase().includes('mother') || name.toLowerCase().includes('mom');

  // Dimensions
  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };

  const dimension = sizeMap[size] || sizeMap.md;

  // Render authentic metallic vector badges (no blocky emojis!)
  const renderInsignia = () => {
    if (isMom) {
      // Chief Concours Crown & Laurel Wreath in Imperial Gold
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full p-1" fill="none">
          <circle cx="24" cy="24" r="22" fill="#0A1728" stroke="#D4AF37" strokeWidth="2" />
          <circle cx="24" cy="24" r="19" stroke="#E6CA65" strokeWidth="0.75" strokeDasharray="2 2" />
          {/* Imperial Laurel Crown */}
          <path
            d="M14 28C14 28 17 32 24 32C31 32 34 28 34 28"
            stroke="#D4AF37"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M17 19L20 25L24 18L28 25L31 19L33 27H15L17 19Z"
            fill="url(#goldGradMom)"
            stroke="#FDE68A"
            strokeWidth="1"
          />
          <circle cx="24" cy="18" r="1.5" fill="#FFF" />
          <circle cx="17" cy="19" r="1.5" fill="#FFF" />
          <circle cx="31" cy="19" r="1.5" fill="#FFF" />
          <defs>
            <linearGradient id="goldGradMom" x1="15" y1="18" x2="33" y2="27" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="0.5" stopColor="#FCD34D" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
        </svg>
      );
    }

    if (isCj) {
      // C. J.: Gold-Winged Classic Grand Prix Speedster Crest
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full p-1" fill="none">
          <circle cx="24" cy="24" r="22" fill="#061224" stroke="#D4AF37" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="18" fill="#091A33" stroke="#F59E0B" strokeWidth="0.75" />
          {/* Swept Speed Wings */}
          <path
            d="M9 22C14 20 19 22 24 26C29 22 34 20 39 22C36 26 31 29 24 31C17 29 12 26 9 22Z"
            fill="url(#goldGradCj)"
            opacity="0.85"
          />
          {/* Sleek Low-Slung Classic Roadster Silhouette */}
          <path
            d="M15 25C17 22 22 20 26 20C30 20 33 22 35 25L37 27C37 28 35 29 33 29H15C13 29 12 28 13 27L15 25Z"
            fill="#FDE68A"
          />
          {/* Wire Wheel Spinners */}
          <circle cx="18" cy="28" r="2.5" fill="#061224" stroke="#D4AF37" strokeWidth="1.2" />
          <circle cx="30" cy="28" r="2.5" fill="#061224" stroke="#D4AF37" strokeWidth="1.2" />
          {/* Driver Initial */}
          <text
            x="24"
            y="17"
            textAnchor="middle"
            fill="#FDE68A"
            fontSize="8"
            fontFamily="serif"
            fontWeight="900"
            letterSpacing="0.5"
          >
            CJ
          </text>
          <defs>
            <linearGradient id="goldGradCj" x1="9" y1="20" x2="39" y2="31" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D97706" />
              <stop offset="0.5" stopColor="#FBBF24" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
        </svg>
      );
    }

    if (isKk) {
      // K. K.: Royal Amethyst & Gold Jaguar E-Type Coupe Shield
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full p-1" fill="none">
          <circle cx="24" cy="24" r="22" fill="#150A26" stroke="#C084FC" strokeWidth="2" />
          <circle cx="24" cy="24" r="18" fill="#200D3A" stroke="#E9D5FF" strokeWidth="0.75" />
          {/* Sleek Aerodynamic Teardrop Silhouette */}
          <path
            d="M13 26C15 22 21 19 27 19C32 19 35 22 37 26H13Z"
            fill="url(#purpleGradKk)"
          />
          <circle cx="17" cy="27" r="2.2" fill="#150A26" stroke="#D4AF37" strokeWidth="1" />
          <circle cx="31" cy="27" r="2.2" fill="#150A26" stroke="#D4AF37" strokeWidth="1" />
          {/* KK Monogram */}
          <text
            x="24"
            y="16"
            textAnchor="middle"
            fill="#F3E8FF"
            fontSize="8"
            fontFamily="serif"
            fontWeight="900"
          >
            KK
          </text>
          <defs>
            <linearGradient id="purpleGradKk" x1="13" y1="19" x2="37" y2="26" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A855F7" />
              <stop offset="0.5" stopColor="#E879F9" />
              <stop offset="1" stopColor="#7E22CE" />
            </linearGradient>
          </defs>
        </svg>
      );
    }

    if (isEva) {
      // Eva: Radiant Honeycomb Amber & Gold Concours Star
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full p-1" fill="none">
          <circle cx="24" cy="24" r="22" fill="#1C1304" stroke="#F59E0B" strokeWidth="2" />
          <circle cx="24" cy="24" r="18" fill="#2A1B05" stroke="#FDE68A" strokeWidth="0.75" />
          {/* Cheerful Vintage Roadster Silhouette */}
          <path
            d="M15 27C17 23 22 21 27 21C31 21 33 23 35 27H15Z"
            fill="url(#amberGradEva)"
          />
          <circle cx="19" cy="28" r="2.2" fill="#1C1304" stroke="#F59E0B" strokeWidth="1" />
          <circle cx="29" cy="28" r="2.2" fill="#1C1304" stroke="#F59E0B" strokeWidth="1" />
          <text
            x="24"
            y="16"
            textAnchor="middle"
            fill="#FEF3C7"
            fontSize="8"
            fontFamily="serif"
            fontWeight="900"
          >
            EVA
          </text>
          <defs>
            <linearGradient id="amberGradEva" x1="15" y1="21" x2="35" y2="27" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="0.5" stopColor="#FCD34D" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
        </svg>
      );
    }

    // Default Guest Driver: Polished Chrome & Gold Diamond Concours Shield
    return (
      <svg viewBox="0 0 48 48" className="w-full h-full p-1" fill="none">
        <circle cx="24" cy="24" r="22" fill="#081525" stroke="#94A3B8" strokeWidth="2" />
        <circle cx="24" cy="24" r="18" fill="#0E2442" stroke="#CBD5E1" strokeWidth="0.75" />
        {/* Vintage Roadster Silhouette */}
        <path
          d="M14 26C16 22 21 20 26 20C30 20 33 22 35 26H14Z"
          fill="url(#silverGradGuest)"
        />
        <circle cx="18" cy="27" r="2.2" fill="#081525" stroke="#94A3B8" strokeWidth="1" />
        <circle cx="30" cy="27" r="2.2" fill="#081525" stroke="#94A3B8" strokeWidth="1" />
        <text
          x="24"
          y="16"
          textAnchor="middle"
          fill="#E2E8F0"
          fontSize="7"
          fontFamily="serif"
          fontWeight="900"
          letterSpacing="0.5"
        >
          DRV
        </text>
        <defs>
          <linearGradient id="silverGradGuest" x1="14" y1="20" x2="35" y2="26" gradientUnits="userSpaceOnUse">
            <stop stopColor="#94A3B8" />
            <stop offset="0.5" stopColor="#F1F5F9" />
            <stop offset="1" stopColor="#64748B" />
          </linearGradient>
        </defs>
      </svg>
    );
  };

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <div className={`relative ${dimension} shrink-0 drop-shadow-[0_2px_8px_rgba(212,175,55,0.25)] transition-transform hover:scale-105`}>
        {renderInsignia()}
      </div>
      {showLabel && (
        <span className="font-bold text-white font-serif tracking-tight truncate">
          {name}
        </span>
      )}
    </div>
  );
};
