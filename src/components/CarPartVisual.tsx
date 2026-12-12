import React from 'react';
import { getCarBodySpec, getPaintDisplayColors } from '../utils/car3dGeometry';
import type { CarSlotType } from './ClassicCarWorkshop';

interface CarPartVisualProps {
  slot: CarSlotType;
  partId: string;
  carId: string;
  paintId?: string | null;
  className?: string;
}

/**
 * Renders an authentic automotive part blueprint visual showing the EXACT real piece
 * being placed onto the selected classic car (hood, nose/grille, tail/exhaust, doors/roof,
 * wheels, seats, steering wheel, or lacquer finish) — no generic emojis!
 */
export const CarPartVisual: React.FC<CarPartVisualProps> = ({
  slot,
  partId,
  carId,
  paintId,
  className = 'w-14 h-11',
}) => {
  const spec = getCarBodySpec(carId);
  const paint = getPaintDisplayColors(slot === 'paint' ? partId : paintId, carId);
  const safeId = `${partId}_${paintId || 'raw'}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  if (slot === 'engine') {
    // Real sculpted hood + exact powerplant preview
    return (
      <svg viewBox="0 0 96 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`hood_${safeId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={paint.light} />
            <stop offset="100%" stopColor={paint.body} />
          </linearGradient>
        </defs>
        {/* Sculpted hood & front fender */}
        <path
          d="M10 46 L18 28 Q48 20 82 26 L88 46 L68 46 A12 12 0 0 0 44 46 Z"
          fill={`url(#hood_${safeId})`}
          stroke="#e2e8f0"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Racing stripe */}
        {paintId && <path d="M22 28 L80 28" stroke={paint.stripe} strokeWidth="2.5" strokeOpacity="0.9" />}
        {/* Part-specific powerplant */}
        {partId === 'engine_supercharged_v8' && (
          <g>
            <rect x="34" y="13" width="26" height="12" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
            <rect x="38" y="6" width="24" height="9" rx="2" fill="#f8fafc" stroke="#475569" strokeWidth="1.2" />
            <circle cx="62" cy="10.5" r="3" fill="#dc2626" />
          </g>
        )}
        {partId === 'engine_v12_quad' && (
          <g>
            <rect x="28" y="21" width="38" height="5" rx="1" fill="#0f172a" />
            {[32, 38, 44, 50, 56, 62].map((x) => (
              <path key={x} d={`M${x - 1.8} 13 L${x + 1.8} 13 L${x + 1} 22 L${x - 1} 22 Z`} fill="#eab308" />
            ))}
          </g>
        )}
        {partId === 'engine_jet_thrusters' && (
          <g>
            <rect x="26" y="13" width="38" height="10" rx="5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
            <polygon points="64,14 74,18 64,22" fill="#eab308" />
            <circle cx="26" cy="18" r="4.5" fill="#38bdf8" />
          </g>
        )}
        {partId === 'engine_lightning_core' && (
          <g>
            <ellipse cx="48" cy="21" rx="14" ry="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <ellipse cx="48" cy="21" rx="8" ry="3.2" fill="#38bdf8" />
          </g>
        )}
        {partId === 'engine_default_inline6' && (
          <g>
            {spec.archetype === 'mustang_boss429' || spec.archetype === 'shelby_cobra' ? (
              <path d="M30 24 L36 16 L60 16 L63 24 Z" fill="#1e293b" stroke="#94a3b8" strokeWidth="1" />
            ) : spec.archetype === 'ferrari_250tr' ? (
              <g>
                <rect x="30" y="20" width="32" height="5" rx="1" fill="#dc2626" />
                {[34, 40, 46, 52, 58].map((x) => (
                  <rect key={x} x={x} y="15" width="2.4" height="6" fill="#f8fafc" />
                ))}
              </g>
            ) : (
              <path d="M26 26 Q48 18 70 25" fill="none" stroke="#f8fafc" strokeOpacity="0.65" strokeWidth="2" />
            )}
          </g>
        )}
        {/* Wheel arch shadow */}
        <path d="M45 48 A11 11 0 0 1 67 48" fill="none" stroke="#fbbf24" strokeOpacity="0.5" strokeDasharray="3 2" />
      </svg>
    );
  }

  if (slot === 'grille') {
    // Real front-facing nose cone, headlamps & car-exact grille
    return (
      <svg viewBox="0 0 96 64" className={className} aria-hidden="true">
        <rect
          x="10"
          y="16"
          width="76"
          height="32"
          rx={spec.archetype === 'dodge_charger' || spec.archetype === 'mustang_boss429' ? 5 : 14}
          fill={paint.body}
          stroke="#e2e8f0"
          strokeOpacity="0.4"
          strokeWidth="1.5"
        />
        {/* Headlamps */}
        {spec.archetype === 'dodge_charger' ? (
          <g>
            <rect x="14" y="24" width="68" height="15" rx="2" fill="#090d16" stroke="#e2e8f0" strokeWidth="1.5" />
            <rect x="46.5" y="23" width="3" height="17" fill="#f8fafc" />
            <rect x="17" y="29" width="12" height="4" rx="1" fill="#fde047" />
            <rect x="67" y="29" width="12" height="4" rx="1" fill="#fde047" />
          </g>
        ) : (
          <g>
            <circle cx="21" cy="31" r="6.5" fill="#fef08a" stroke="#f8fafc" strokeWidth="1.8" />
            <circle cx="75" cy="31" r="6.5" fill="#fef08a" stroke="#f8fafc" strokeWidth="1.8" />
            <rect x="31" y="24" width="34" height="15" rx="4" fill="#090d16" stroke="#e2e8f0" strokeWidth="1.6" />
          </g>
        )}

        {/* Grille Insert */}
        {partId === 'grille_shark_teeth' ? (
          <g fill="#f8fafc">
            {[34, 40, 46, 52, 58].map((x) => (
              <polygon key={x} points={`${x},25 ${x + 4},25 ${x + 2},32`} />
            ))}
            {[36, 42, 48, 54].map((x) => (
              <polygon key={x} points={`${x},38 ${x + 4},38 ${x + 2},31`} />
            ))}
          </g>
        ) : partId === 'grille_ram_air' ? (
          <g>
            <circle cx="40" cy="31.5" r="5" fill="#cbd5e1" stroke="#475569" />
            <circle cx="40" cy="31.5" r="2.8" fill="#b91c1c" />
            <circle cx="56" cy="31.5" r="5" fill="#cbd5e1" stroke="#475569" />
            <circle cx="56" cy="31.5" r="2.8" fill="#b91c1c" />
          </g>
        ) : partId === 'grille_dragon_crest' ? (
          <g>
            <line x1="32" y1="31.5" x2="64" y2="31.5" stroke="#eab308" strokeWidth="2.5" />
            <circle cx="48" cy="31.5" r="5.5" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
          </g>
        ) : partId === 'grille_bullbar_fog' ? (
          <g>
            <line x1="20" y1="27" x2="76" y2="27" stroke="#f8fafc" strokeWidth="2.5" />
            <line x1="20" y1="37" x2="76" y2="37" stroke="#f8fafc" strokeWidth="2.2" />
            <circle cx="38" cy="23" r="4.5" fill="#facc15" stroke="#f8fafc" strokeWidth="1.2" />
            <circle cx="58" cy="23" r="4.5" fill="#facc15" stroke="#f8fafc" strokeWidth="1.2" />
          </g>
        ) : spec.archetype === 'gullwing_300sl' ? (
          <g>
            <line x1="32" y1="31.5" x2="64" y2="31.5" stroke="#f8fafc" strokeWidth="2.4" />
            <circle cx="48" cy="31.5" r="5.2" fill="none" stroke="#eab308" strokeWidth="1.8" />
          </g>
        ) : spec.archetype === 'aston_db' ? (
          <g stroke="#e2e8f0" strokeWidth="1.3">
            <line x1="33" y1="27" x2="63" y2="27" />
            <line x1="33" y1="31.5" x2="63" y2="31.5" />
            <line x1="33" y1="36" x2="63" y2="36" />
          </g>
        ) : (
          <g stroke="#cbd5e1" strokeWidth="1.4">
            {[36, 42, 48, 54, 60].map((x) => (
              <line key={x} x1={x} y1="25" x2={x} y2="38" />
            ))}
          </g>
        )}

        {/* Chrome Front Bumper */}
        <rect x="8" y="45" width="80" height="5" rx="2.5" fill="#e2e8f0" />
      </svg>
    );
  }

  if (slot === 'aero') {
    // Real Doors, Windshield, Coupe/Roadster Roofline & Rear Aero piece
    return (
      <svg viewBox="0 0 96 64" className={className} aria-hidden="true">
        {/* Main door body */}
        <rect x="16" y="34" width="64" height="17" rx="3" fill={paint.body} stroke="#e2e8f0" strokeOpacity="0.45" strokeWidth="1.4" />
        <line x1="20" y1="40" x2="76" y2="40" stroke={paint.stripe} strokeWidth="1.5" />
        {/* Roof OR Open Roadster windshield */}
        {spec.openTop ? (
          <g>
            <path d="M56 34 L48 22" stroke="#9ad0ff" strokeWidth="3.2" strokeLinecap="round" />
            {spec.hasRollBar && (
              <path d="M30 34 L30 22 A5 5 0 0 1 40 22 L40 34" fill="none" stroke="#e2e8f0" strokeWidth="2.4" />
            )}
          </g>
        ) : (
          <path
            d="M22 34 L34 18 L60 18 L72 34 Z"
            fill={paint.light}
            stroke="#e2e8f0"
            strokeOpacity="0.5"
            strokeWidth="1.4"
          />
        )}
        {!spec.openTop && <path d="M35 20 L58 20 L66 32 L28 32 Z" fill="#7dd3fc" fillOpacity="0.42" />}

        {/* Part-specific Aero attachment */}
        {partId === 'aero_gt_wing' && (
          <g>
            <line x1="18" y1="34" x2="16" y2="18" stroke="#e2e8f0" strokeWidth="2.2" />
            <rect x="6" y="14" width="22" height="4.5" rx="1.5" fill="#0f172a" stroke="#eab308" strokeWidth="1.2" />
          </g>
        )}
        {partId === 'aero_rocket_fins' && (
          <g>
            <polygon points="8,14 26,34 12,34" fill={paint.light} stroke="#f8fafc" strokeWidth="1.2" />
            <circle cx="9" cy="16" r="2.6" fill="#ef4444" />
          </g>
        )}
        {partId === 'aero_ducktail' && (
          <path d="M16 34 L10 26 L18 28 L24 34 Z" fill={paint.light} stroke="#f8fafc" strokeWidth="1.2" />
        )}
        {partId === 'aero_siren_beacon' && (
          <g>
            <rect x="42" y="13" width="10" height="4" rx="1" fill="#e2e8f0" />
            <rect x="44" y="7" width="6" height="6" rx="2" fill="#fbbf24" />
          </g>
        )}
      </svg>
    );
  }

  if (slot === 'exhaust') {
    // Real Rear Tail, Car-Exact Taillights & Exhaust Pipes
    return (
      <svg viewBox="0 0 96 64" className={className} aria-hidden="true">
        <rect x="10" y="15" width="76" height="28" rx="9" fill={paint.body} stroke="#e2e8f0" strokeOpacity="0.45" strokeWidth="1.4" />
        {/* Car-exact taillights */}
        {spec.archetype === 'mustang_boss429' ? (
          <g fill="#ef4444">
            {[16, 21, 26, 65, 70, 75].map((x) => (
              <rect key={x} x={x} y="23" width="3.5" height="11" rx="1" />
            ))}
          </g>
        ) : spec.archetype === 'corvette_c2' ? (
          <g fill="#ef4444" stroke="#f8fafc" strokeWidth="1">
            {[20, 30, 66, 76].map((cx) => (
              <circle key={cx} cx={cx} cy="29" r="4" />
            ))}
          </g>
        ) : spec.archetype === 'dodge_charger' ? (
          <g>
            <rect x="14" y="23" width="68" height="11" rx="2" fill="#090d16" />
            <rect x="17" y="26" width="27" height="5" rx="1" fill="#ef4444" />
            <rect x="52" y="26" width="27" height="5" rx="1" fill="#ef4444" />
          </g>
        ) : (
          <g>
            <rect x="16" y="24" width="16" height="8" rx="3" fill="#ef4444" stroke="#e2e8f0" strokeWidth="1.2" />
            <rect x="64" y="24" width="16" height="8" rx="3" fill="#ef4444" stroke="#e2e8f0" strokeWidth="1.2" />
          </g>
        )}
        {/* Gold license plate */}
        <rect x="41" y="25" width="14" height="9" rx="1.5" fill="#eab308" />
        {/* Rear chrome bumper */}
        <rect x="8" y="42" width="80" height="4.5" rx="2" fill="#e2e8f0" />

        {/* Exhaust pipes */}
        {partId === 'exhaust_quad_flame' ? (
          <g>
            {[28, 36, 60, 68].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="52" r="3.4" fill="#cbd5e1" stroke="#475569" />
                <circle cx={cx} cy="52" r="1.9" fill="#f97316" />
              </g>
            ))}
          </g>
        ) : partId === 'exhaust_side_pipes' ? (
          <g>
            <rect x="6" y="49" width="28" height="5" rx="2.5" fill="#f8fafc" stroke="#64748b" />
            <rect x="62" y="49" width="28" height="5" rx="2.5" fill="#f8fafc" stroke="#64748b" />
          </g>
        ) : partId === 'exhaust_cannon_mega' ? (
          <g>
            <circle cx="32" cy="52" r="5.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.4" />
            <circle cx="32" cy="52" r="3.2" fill="#0f172a" />
            <circle cx="64" cy="52" r="5.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.4" />
            <circle cx="64" cy="52" r="3.2" fill="#0f172a" />
          </g>
        ) : (
          <g>
            <circle cx={spec.archetype === 'jaguar_etype' ? 43 : 33} cy="52" r="3.8" fill="#e2e8f0" stroke="#475569" />
            <circle cx={spec.archetype === 'jaguar_etype' ? 53 : 63} cy="52" r="3.8" fill="#e2e8f0" stroke="#475569" />
          </g>
        )}
      </svg>
    );
  }

  if (slot === 'wheels') {
    const isGold = partId === 'wheels_gold_dayton';
    const isWhitewall = partId === 'wheels_whitewall';
    const isDrag = partId === 'wheels_drag_mags';
    const isMud = partId === 'wheels_offroad_mud';
    const rimColor = isGold ? '#eab308' : '#e2e8f0';

    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r={isMud ? 27 : 25} fill="#181c24" stroke="#334155" strokeWidth="2" />
        {isMud && (
          <circle cx="32" cy="32" r="27" fill="none" stroke="#0f172a" strokeWidth="4" strokeDasharray="5 4" />
        )}
        {isWhitewall && (
          <>
            <circle cx="32" cy="32" r="19.5" fill="none" stroke="#f8fafc" strokeWidth="4.2" />
            <circle cx="32" cy="32" r="21.5" fill="none" stroke="#dc2626" strokeWidth="1.2" />
          </>
        )}
        <circle cx="32" cy="32" r="15" fill="#0f172a" stroke={rimColor} strokeWidth="2.8" />
        {isDrag ? (
          [0, 72, 144, 216, 288].map((deg) => (
            <rect
              key={deg}
              x="29.8"
              y="18"
              width="4.4"
              height="14"
              rx="1"
              fill={rimColor}
              transform={`rotate(${deg} 32 32)`}
            />
          ))
        ) : (
          [0, 30, 60, 90, 120, 150].map((deg) => (
            <line
              key={deg}
              x1="32"
              y1="18"
              x2="32"
              y2="46"
              stroke={rimColor}
              strokeWidth="1.4"
              transform={`rotate(${deg} 32 32)`}
            />
          ))
        )}
        <circle cx="32" cy="32" r="4.5" fill={rimColor} />
        <line x1="25" y1="32" x2="39" y2="32" stroke={rimColor} strokeWidth="2" />
      </svg>
    );
  }

  if (slot === 'interior') {
    const map: Record<string, { main: string; trim: string }> = {
      interior_default_navy: { main: '#173766', trim: '#eab308' },
      interior_ruby_racing: { main: '#991b1b', trim: '#fef08a' },
      interior_ivory_lounge: { main: '#f5f0e1', trim: '#d4af37' },
      interior_gold_throne: { main: '#b7881f', trim: '#fef3c7' },
      interior_flight_sim: { main: '#1e293b', trim: '#38bdf8' },
    };
    const c = map[partId] || map.interior_default_navy;
    return (
      <svg viewBox="0 0 96 64" className={className} aria-hidden="true">
        {partId === 'interior_ivory_lounge' ? (
          <g>
            <rect x="14" y="16" width="68" height="24" rx="6" fill={c.main} stroke={c.trim} strokeWidth="2" />
            <rect x="12" y="38" width="72" height="14" rx="4" fill={c.main} stroke={c.trim} strokeWidth="1.5" />
          </g>
        ) : (
          <g>
            {[20, 56].map((x) => (
              <g key={x}>
                <rect x={x + 4} y="8" width="12" height="8" rx="3" fill={c.main} stroke={c.trim} strokeWidth="1.2" />
                <rect x={x} y="16" width="20" height="24" rx="4" fill={c.main} stroke={c.trim} strokeWidth="1.4" />
                <line x1={x + 10} y1="18" x2={x + 10} y2="38" stroke={c.trim} strokeWidth="2.2" />
                <rect x={x - 1} y="40" width="22" height="12" rx="3" fill={c.main} stroke={c.trim} strokeWidth="1.2" />
              </g>
            ))}
            <rect x="44" y="30" width="8" height="22" rx="2" fill="#0f172a" stroke="#64748b" />
            <circle cx="48" cy="26" r="3" fill={c.trim} />
          </g>
        )}
      </svg>
    );
  }

  if (slot === 'steering') {
    const isYoke = partId === 'steering_f1_yoke' || partId === 'steering_flight_yoke';
    const rim =
      partId === 'steering_gold_chain'
        ? '#eab308'
        : partId === 'steering_banjo_ivory'
        ? '#f8fafc'
        : '#8b4513';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {isYoke ? (
          <g>
            <rect x="12" y="24" width="40" height="16" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.6" />
            <rect x="10" y="18" width="7" height="28" rx="3" fill="#eab308" />
            <rect x="47" y="18" width="7" height="28" rx="3" fill="#eab308" />
            <circle cx="32" cy="32" r="5" fill="#38bdf8" />
          </g>
        ) : (
          <g>
            <circle cx="32" cy="32" r="21" fill="none" stroke={rim} strokeWidth="5.5" />
            <line x1="32" y1="32" x2="14" y2="25" stroke="#e2e8f0" strokeWidth="3" />
            <line x1="32" y1="32" x2="50" y2="25" stroke="#e2e8f0" strokeWidth="3" />
            <line x1="32" y1="32" x2="32" y2="51" stroke="#e2e8f0" strokeWidth="3" />
            <circle cx="32" cy="32" r="6" fill="#eab308" stroke="#f8fafc" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    );
  }

  // Paint & Concours Lacquer finish swatch showing sculpted car fender reflection + twin stripes
  return (
    <svg viewBox="0 0 96 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`paint_${safeId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={paint.light} />
          <stop offset="55%" stopColor={paint.body} />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>
      <rect x="8" y="10" width="80" height="44" rx="10" fill={`url(#paint_${safeId})`} stroke="#e2e8f0" strokeOpacity="0.45" strokeWidth="1.5" />
      {/* Twin racing stripes */}
      <rect x="38" y="10" width="7" height="44" fill={paint.stripe} fillOpacity="0.92" />
      <rect x="51" y="10" width="7" height="44" fill={paint.stripe} fillOpacity="0.92" />
      {/* Concours gloss specular streak */}
      <path d="M16 20 Q48 12 80 18" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
};
