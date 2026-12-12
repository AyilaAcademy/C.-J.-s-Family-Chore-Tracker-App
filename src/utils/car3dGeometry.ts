import * as THREE from 'three';

export type CarSlotKey =
  | 'wheels'
  | 'engine'
  | 'grille'
  | 'exhaust'
  | 'interior'
  | 'steering'
  | 'aero'
  | 'paint';

export type CarArchetype =
  | 'gullwing_300sl'
  | 'aston_db'
  | 'ferrari_250tr'
  | 'jaguar_etype'
  | 'corvette_c2'
  | 'shelby_cobra'
  | 'porsche_356'
  | 'mustang_boss429'
  | 'dodge_charger'
  | 'toyota_2000gt'
  | 'lamborghini_miura';

export interface CarBodySpec {
  archetype: CarArchetype;
  displayLabel: string;
  openTop: boolean;
  midEngine: boolean;
  wheelbaseFront: number;
  wheelbaseRear: number;
  halfWidth: number;
  noseTipX: number;
  tailTipX: number;
  hoodFrontY: number;
  hoodRearY: number;
  roofHeight: number;
  roofStartX: number;
  roofEndX: number;
  tailHeight: number;
  defaultBaseHex: number;
  defaultStripeHex: number;
  hasGoldLowerSill?: boolean;
  hasBumblebeeTailStripe?: boolean;
  hasSplitRearWindow?: boolean;
  hasPontoonFenders?: boolean;
  hasFlyingButtress?: boolean;
  hasRollBar?: boolean;
  hasLouvers?: boolean;
}

export function getCarBodySpec(carId: string): CarBodySpec {
  switch (carId) {
    case 'aston_martin_db4gt_1961':
    case 'aston_martin_db5_1964':
      return {
        archetype: 'aston_db',
        displayLabel: carId === 'aston_martin_db5_1964' ? '1964 DB5 Grand Tourer' : '1961 DB4 GT Zagato',
        openTop: false,
        midEngine: false,
        wheelbaseFront: 1.32,
        wheelbaseRear: -1.28,
        halfWidth: 0.84,
        noseTipX: 2.36,
        tailTipX: -2.28,
        hoodFrontY: 0.72,
        hoodRearY: 0.88,
        roofHeight: 1.27,
        roofStartX: 0.32,
        roofEndX: -0.74,
        tailHeight: 0.78,
        defaultBaseHex: 0x0b254a,
        defaultStripeHex: 0xd4af37,
      };
    case 'ferrari_250_tr_1958':
      return {
        archetype: 'ferrari_250tr',
        displayLabel: '1958 Ferrari 250 Testa Rossa',
        openTop: true,
        midEngine: false,
        wheelbaseFront: 1.38,
        wheelbaseRear: -1.26,
        halfWidth: 0.86,
        noseTipX: 2.48,
        tailTipX: -2.24,
        hoodFrontY: 0.64,
        hoodRearY: 0.82,
        roofHeight: 1.04,
        roofStartX: 0.34,
        roofEndX: -0.68,
        tailHeight: 0.76,
        defaultBaseHex: 0x0b2144,
        defaultStripeHex: 0xd4af37,
        hasPontoonFenders: true,
      };
    case 'jaguar_etype_1963':
      return {
        archetype: 'jaguar_etype',
        displayLabel: '1963 Jaguar E-Type Roadster',
        openTop: true,
        midEngine: false,
        wheelbaseFront: 1.46,
        wheelbaseRear: -1.24,
        halfWidth: 0.82,
        noseTipX: 2.58,
        tailTipX: -2.22,
        hoodFrontY: 0.62,
        hoodRearY: 0.84,
        roofHeight: 1.06,
        roofStartX: 0.14,
        roofEndX: -0.78,
        tailHeight: 0.73,
        defaultBaseHex: 0x0a2240,
        defaultStripeHex: 0xe6c87a,
      };
    case 'corvette_stingray_1963':
      return {
        archetype: 'corvette_c2',
        displayLabel: '1963 Corvette Split-Window',
        openTop: false,
        midEngine: false,
        wheelbaseFront: 1.34,
        wheelbaseRear: -1.26,
        halfWidth: 0.87,
        noseTipX: 2.46,
        tailTipX: -2.32,
        hoodFrontY: 0.65,
        hoodRearY: 0.85,
        roofHeight: 1.22,
        roofStartX: 0.24,
        roofEndX: -0.66,
        tailHeight: 0.72,
        defaultBaseHex: 0x0a2248,
        defaultStripeHex: 0xd4af37,
        hasSplitRearWindow: true,
      };
    case 'shelby_cobra_1965':
      return {
        archetype: 'shelby_cobra',
        displayLabel: '1965 Shelby Cobra 427 S/C',
        openTop: true,
        midEngine: false,
        wheelbaseFront: 1.26,
        wheelbaseRear: -1.18,
        halfWidth: 0.9,
        noseTipX: 2.28,
        tailTipX: -2.08,
        hoodFrontY: 0.66,
        hoodRearY: 0.84,
        roofHeight: 1.05,
        roofStartX: 0.32,
        roofEndX: -0.58,
        tailHeight: 0.74,
        defaultBaseHex: 0x0c2b5c,
        defaultStripeHex: 0xf4d06f,
        hasRollBar: true,
      };
    case 'porsche_356_1954':
      return {
        archetype: 'porsche_356',
        displayLabel: '1954 Porsche 356 Speedster',
        openTop: true,
        midEngine: false,
        wheelbaseFront: 1.18,
        wheelbaseRear: -1.16,
        halfWidth: 0.81,
        noseTipX: 2.16,
        tailTipX: -2.14,
        hoodFrontY: 0.62,
        hoodRearY: 0.82,
        roofHeight: 1.01,
        roofStartX: 0.36,
        roofEndX: -0.52,
        tailHeight: 0.74,
        defaultBaseHex: 0x0b2242,
        defaultStripeHex: 0xd4af37,
      };
    case 'mustang_boss429_1969':
      return {
        archetype: 'mustang_boss429',
        displayLabel: '1969 Mustang Boss 429',
        openTop: false,
        midEngine: false,
        wheelbaseFront: 1.38,
        wheelbaseRear: -1.32,
        halfWidth: 0.89,
        noseTipX: 2.46,
        tailTipX: -2.38,
        hoodFrontY: 0.74,
        hoodRearY: 0.88,
        roofHeight: 1.25,
        roofStartX: 0.22,
        roofEndX: -0.78,
        tailHeight: 0.79,
        defaultBaseHex: 0x0b1f3b,
        defaultStripeHex: 0xd4af37,
      };
    case 'dodge_charger_rt_1969':
      return {
        archetype: 'dodge_charger',
        displayLabel: '1969 Dodge Charger R/T',
        openTop: false,
        midEngine: false,
        wheelbaseFront: 1.46,
        wheelbaseRear: -1.38,
        halfWidth: 0.92,
        noseTipX: 2.58,
        tailTipX: -2.48,
        hoodFrontY: 0.76,
        hoodRearY: 0.89,
        roofHeight: 1.27,
        roofStartX: 0.28,
        roofEndX: -0.78,
        tailHeight: 0.82,
        defaultBaseHex: 0x0a1c36,
        defaultStripeHex: 0xd4af37,
        hasFlyingButtress: true,
        hasBumblebeeTailStripe: true,
      };
    case 'toyota_2000gt_1967':
      return {
        archetype: 'toyota_2000gt',
        displayLabel: '1967 Toyota 2000GT',
        openTop: false,
        midEngine: false,
        wheelbaseFront: 1.4,
        wheelbaseRear: -1.24,
        halfWidth: 0.8,
        noseTipX: 2.48,
        tailTipX: -2.2,
        hoodFrontY: 0.61,
        hoodRearY: 0.82,
        roofHeight: 1.18,
        roofStartX: 0.14,
        roofEndX: -0.76,
        tailHeight: 0.74,
        defaultBaseHex: 0x0b254a,
        defaultStripeHex: 0xe6c465,
      };
    case 'lamborghini_miura_sv_1971':
      return {
        archetype: 'lamborghini_miura',
        displayLabel: '1971 Lamborghini Miura SV',
        openTop: false,
        midEngine: true,
        wheelbaseFront: 1.32,
        wheelbaseRear: -1.3,
        halfWidth: 0.91,
        noseTipX: 2.44,
        tailTipX: -2.34,
        hoodFrontY: 0.54,
        hoodRearY: 0.76,
        roofHeight: 1.09,
        roofStartX: 0.44,
        roofEndX: -0.58,
        tailHeight: 0.76,
        defaultBaseHex: 0x091d3f,
        defaultStripeHex: 0xd4af37,
        hasGoldLowerSill: true,
        hasLouvers: true,
      };
    case 'mercedes_300sl_1957':
    default:
      return {
        archetype: 'gullwing_300sl',
        displayLabel: '1957 Mercedes 300 SL Gullwing',
        openTop: false,
        midEngine: false,
        wheelbaseFront: 1.34,
        wheelbaseRear: -1.28,
        halfWidth: 0.84,
        noseTipX: 2.38,
        tailTipX: -2.3,
        hoodFrontY: 0.7,
        hoodRearY: 0.87,
        roofHeight: 1.25,
        roofStartX: 0.34,
        roofEndX: -0.68,
        tailHeight: 0.76,
        defaultBaseHex: 0x0b254a,
        defaultStripeHex: 0xd4af37,
      };
  }
}

export type PaintFinishMode = 'gloss' | 'pearl' | 'matte';

export interface PaintPaletteEntry {
  id: string;
  name: string;
  shortName: string;
  hex: string;
  lightHex: string;
  stripeHex: string;
  base: number;
  stripe: number;
  accent: number;
  metalness: number;
  roughness: number;
}

export const PAINT_PALETTE_LIST: PaintPaletteEntry[] = [
  {
    id: 'paint_factory_showroom',
    name: 'Factory Showroom Original',
    shortName: 'Factory',
    hex: '#1e3a5f',
    lightHex: '#3b6ea5',
    stripeHex: '#d4af37',
    base: 0x0b254a,
    stripe: 0xd4af37,
    accent: 0xf5d061,
    metalness: 0.74,
    roughness: 0.15,
  },
  {
    id: 'paint_default_navy',
    name: 'Midnight Navy & Gold',
    shortName: 'Navy',
    hex: '#0b254a',
    lightHex: '#1d4d8f',
    stripeHex: '#d4af37',
    base: 0x0b254a,
    stripe: 0xd4af37,
    accent: 0xf5d061,
    metalness: 0.72,
    roughness: 0.16,
  },
  {
    id: 'paint_silver_birch',
    name: 'Silver Birch Metallic',
    shortName: 'Silver',
    hex: '#b8c4d0',
    lightHex: '#e2e8f0',
    stripeHex: '#334155',
    base: 0xb8c4d0,
    stripe: 0x334155,
    accent: 0xf8fafc,
    metalness: 0.86,
    roughness: 0.14,
  },
  {
    id: 'paint_ruby_candy',
    name: 'Rosso Corsa Ruby Red',
    shortName: 'Red',
    hex: '#b91c1c',
    lightHex: '#ef4444',
    stripeHex: '#f8fafc',
    base: 0xb91c1c,
    stripe: 0xf8fafc,
    accent: 0xf3e2b3,
    metalness: 0.72,
    roughness: 0.14,
  },
  {
    id: 'paint_jet_black',
    name: 'Concours Jet Black',
    shortName: 'Black',
    hex: '#0d1117',
    lightHex: '#334155',
    stripeHex: '#d4af37',
    base: 0x0d1117,
    stripe: 0xd4af37,
    accent: 0xf5d061,
    metalness: 0.85,
    roughness: 0.11,
  },
  {
    id: 'paint_pearl_white',
    name: 'Wimbledon Pearl White',
    shortName: 'White',
    hex: '#f1f5f9',
    lightHex: '#ffffff',
    stripeHex: '#1d4ed8',
    base: 0xf1f5f9,
    stripe: 0x1d4ed8,
    accent: 0x3b82f6,
    metalness: 0.32,
    roughness: 0.14,
  },
  {
    id: 'paint_electric_blue',
    name: 'Guardsman Racing Blue',
    shortName: 'Blue',
    hex: '#1d4ed8',
    lightHex: '#3b82f6',
    stripeHex: '#f8fafc',
    base: 0x1d4ed8,
    stripe: 0xf8fafc,
    accent: 0x93c5fd,
    metalness: 0.72,
    roughness: 0.15,
  },
  {
    id: 'paint_sky_cobalt',
    name: 'Riviera Sky Blue',
    shortName: 'Sky',
    hex: '#0284c7',
    lightHex: '#38bdf8',
    stripeHex: '#f8fafc',
    base: 0x0284c7,
    stripe: 0xf8fafc,
    accent: 0x7dd3fc,
    metalness: 0.68,
    roughness: 0.15,
  },
  {
    id: 'paint_emerald_flake',
    name: 'British Racing Green',
    shortName: 'Green',
    hex: '#09442e',
    lightHex: '#059669',
    stripeHex: '#d4af37',
    base: 0x09442e,
    stripe: 0xd4af37,
    accent: 0xf5d061,
    metalness: 0.72,
    roughness: 0.16,
  },
  {
    id: 'paint_lime_green',
    name: 'Verde Ithaca Lime',
    shortName: 'Lime',
    hex: '#65a30d',
    lightHex: '#84cc16',
    stripeHex: '#0f172a',
    base: 0x65a30d,
    stripe: 0x0f172a,
    accent: 0xbef264,
    metalness: 0.62,
    roughness: 0.15,
  },
  {
    id: 'paint_racing_yellow',
    name: 'Giallo Racing Yellow',
    shortName: 'Yellow',
    hex: '#eab308',
    lightHex: '#fde047',
    stripeHex: '#0f172a',
    base: 0xeab308,
    stripe: 0x0f172a,
    accent: 0xfef08a,
    metalness: 0.56,
    roughness: 0.15,
  },
  {
    id: 'paint_sunset_orange',
    name: 'Tangerine Sunset Orange',
    shortName: 'Orange',
    hex: '#ea580c',
    lightHex: '#fb923c',
    stripeHex: '#0f172a',
    base: 0xea580c,
    stripe: 0x0f172a,
    accent: 0xfdba74,
    metalness: 0.64,
    roughness: 0.15,
  },
  {
    id: 'paint_championship_gold',
    name: 'Championship 24K Gold',
    shortName: 'Gold',
    hex: '#ca8a04',
    lightHex: '#facc15',
    stripeHex: '#0f172a',
    base: 0xca8a04,
    stripe: 0x0f172a,
    accent: 0xfef08a,
    metalness: 0.88,
    roughness: 0.13,
  },
  {
    id: 'paint_turquoise_teal',
    name: 'Miami Turquoise Teal',
    shortName: 'Teal',
    hex: '#0d9488',
    lightHex: '#2dd4bf',
    stripeHex: '#f8fafc',
    base: 0x0d9488,
    stripe: 0xf8fafc,
    accent: 0x99f6e4,
    metalness: 0.68,
    roughness: 0.15,
  },
  {
    id: 'paint_cosmic_galaxy',
    name: 'Cosmic Galaxy Violet',
    shortName: 'Purple',
    hex: '#5b21b6',
    lightHex: '#8b5cf6',
    stripeHex: '#f5d061',
    base: 0x5b21b6,
    stripe: 0xf5d061,
    accent: 0xc4b5fd,
    metalness: 0.78,
    roughness: 0.15,
  },
  {
    id: 'paint_rose_pink',
    name: 'Rose Quartz Pink Pearl',
    shortName: 'Pink',
    hex: '#db2777',
    lightHex: '#f472b6',
    stripeHex: '#f8fafc',
    base: 0xdb2777,
    stripe: 0xf8fafc,
    accent: 0xfbcfe8,
    metalness: 0.65,
    roughness: 0.15,
  },
];

export const PAINT_PALETTES: Record<string, PaintPaletteEntry> = Object.fromEntries(
  PAINT_PALETTE_LIST.map((entry) => [entry.id, entry])
);

export function parseCustomPaintHex(paintId: string | null | undefined): string | null {
  if (!paintId || !paintId.startsWith('paint_custom_')) return null;
  const raw = paintId.slice('paint_custom_'.length);
  return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw.toLowerCase() : null;
}

function hexNumberToString(num: number): string {
  return `#${num.toString(16).padStart(6, '0')}`;
}

function resolvePaintStyle(
  paintId: string | null,
  spec: CarBodySpec
): { base: number; stripe: number; metalness: number; roughness: number; hex: string; lightHex: string; stripeHex: string } {
  const customHex = parseCustomPaintHex(paintId);
  if (customHex) {
    const c = new THREE.Color(customHex);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    const light = c.clone().setHSL(hsl.h, Math.min(1, hsl.s + 0.05), Math.min(0.92, hsl.l + 0.18));
    const stripeHex = hsl.l > 0.62 ? '#0f172a' : '#f8fafc';
    return {
      base: c.getHex(),
      stripe: new THREE.Color(stripeHex).getHex(),
      metalness: hsl.l > 0.8 ? 0.35 : 0.7,
      roughness: 0.15,
      hex: customHex,
      lightHex: `#${light.getHexString()}`,
      stripeHex,
    };
  }

  if (paintId === 'paint_factory_showroom') {
    const baseHex = hexNumberToString(spec.defaultBaseHex);
    const c = new THREE.Color(spec.defaultBaseHex);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    const light = c.clone().setHSL(hsl.h, hsl.s, Math.min(0.92, hsl.l + 0.18));
    return {
      base: spec.defaultBaseHex,
      stripe: spec.defaultStripeHex,
      metalness: hsl.l > 0.78 ? 0.38 : 0.74,
      roughness: 0.15,
      hex: baseHex,
      lightHex: `#${light.getHexString()}`,
      stripeHex: hexNumberToString(spec.defaultStripeHex),
    };
  }

  const entry = paintId ? PAINT_PALETTES[paintId] : null;
  if (entry) {
    return {
      base: entry.base,
      stripe: entry.stripe,
      metalness: entry.metalness,
      roughness: entry.roughness,
      hex: entry.hex,
      lightHex: entry.lightHex,
      stripeHex: entry.stripeHex,
    };
  }

  return {
    base: spec.defaultBaseHex,
    stripe: spec.defaultStripeHex,
    metalness: 0.74,
    roughness: 0.16,
    hex: hexNumberToString(spec.defaultBaseHex),
    lightHex: '#94a3b8',
    stripeHex: hexNumberToString(spec.defaultStripeHex),
  };
}

export function getPaintDisplayColors(
  paintId: string | null | undefined,
  carId: string
): { body: string; light: string; stripe: string } {
  if (!paintId) {
    return { body: '#94a3b8', light: '#cbd5e1', stripe: '#e2e8f0' };
  }
  const spec = getCarBodySpec(carId);
  const resolved = resolvePaintStyle(paintId, spec);
  return {
    body: resolved.hex,
    light: resolved.lightHex,
    stripe: resolved.stripeHex,
  };
}

const INTERIOR_COLORS: Record<string, { main: number; trim: number }> = {
  interior_default_navy: { main: 0x10284c, trim: 0xd4af37 },
  interior_ruby_racing: { main: 0x991b1b, trim: 0xfef08a },
  interior_ivory_lounge: { main: 0xf5f0e1, trim: 0xd4af37 },
  interior_gold_throne: { main: 0xb7881f, trim: 0xfef3c7 },
  interior_flight_sim: { main: 0x1e293b, trim: 0x38bdf8 },
};

function createBodyMaterial(
  paintId: string | null,
  spec: CarBodySpec,
  paintFinish: PaintFinishMode = 'gloss'
): THREE.MeshPhysicalMaterial {
  if (!paintId) {
    return new THREE.MeshPhysicalMaterial({
      color: 0xc2cbd6,
      metalness: 0.84,
      roughness: 0.34,
      clearcoat: 0.12,
      clearcoatRoughness: 0.4,
    });
  }
  const p = resolvePaintStyle(paintId, spec);
  if (paintFinish === 'matte') {
    return new THREE.MeshPhysicalMaterial({
      color: p.base,
      metalness: Math.min(0.35, p.metalness * 0.5),
      roughness: 0.62,
      clearcoat: 0.05,
      clearcoatRoughness: 0.72,
      reflectivity: 0.3,
    });
  }
  if (paintFinish === 'pearl') {
    return new THREE.MeshPhysicalMaterial({
      color: p.base,
      metalness: Math.min(0.88, p.metalness + 0.08),
      roughness: Math.max(0.1, p.roughness - 0.02),
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.9,
      iridescenceIOR: 1.45,
      iridescenceThicknessRange: [140, 420],
      reflectivity: 1.0,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: p.base,
    metalness: p.metalness,
    roughness: p.roughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
  });
}

function createStripeMaterial(
  paintId: string | null,
  spec: CarBodySpec,
  paintFinish: PaintFinishMode = 'gloss'
): THREE.MeshPhysicalMaterial {
  const p = paintId ? resolvePaintStyle(paintId, spec) : null;
  return new THREE.MeshPhysicalMaterial({
    color: p ? p.stripe : 0x94a3b8,
    metalness: p ? (paintFinish === 'matte' ? 0.25 : 0.85) : 0.4,
    roughness: p ? (paintFinish === 'matte' ? 0.58 : 0.15) : 0.55,
    clearcoat: p && paintFinish !== 'matte' ? 0.9 : 0.05,
  });
}

function createChromeMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.96,
    roughness: 0.07,
  });
}

function createGoldMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.15,
  });
}

function createGlassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x9ad0ff,
    metalness: 0.1,
    roughness: 0.05,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function tagSlot(obj: THREE.Object3D, slot: CarSlotKey) {
  obj.traverse((child) => {
    child.userData.slot = slot;
  });
}

/**
 * Applies a golden holographic blueprint preview look to a real 3D piece so kids
 * can see the exact real piece hovering over the car BEFORE bolting it on!
 */
export function applyPreviewHoloStyle(group: THREE.Group, isLocked: boolean) {
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const nextMats = mats.map((m) => {
        const cloned = m.clone() as THREE.MeshStandardMaterial;
        cloned.transparent = true;
        cloned.opacity = isLocked ? 0.56 : 0.78;
        if ('emissive' in cloned && cloned.emissive) {
          cloned.emissive = new THREE.Color(isLocked ? 0x38bdf8 : 0xfbbf24);
          cloned.emissiveIntensity = isLocked ? 0.25 : 0.32;
        }
        return cloned;
      });
      mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
    }
  });
}

/**
 * Bare tubular steel chassis matched to the exact car's wheelbase and width
 */
export function buildChassisGroup(spec: CarBodySpec, hasWheels: boolean): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.34 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.46 });
  const jackRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.45, roughness: 0.36 });
  const chrome = createChromeMaterial();

  const railLen = spec.noseTipX - spec.tailTipX - 0.65;
  const railCenterX = (spec.noseTipX + spec.tailTipX) * 0.5;
  const railZ = spec.halfWidth * 0.62;

  for (const z of [-railZ, railZ]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.1, 0.1), steelMat);
    rail.position.set(railCenterX, 0.32, z);
    rail.castShadow = true;
    g.add(rail);
  }

  // Tubular crossmembers
  const crossXs = [
    spec.tailTipX + 0.55,
    spec.wheelbaseRear,
    0,
    spec.wheelbaseFront,
    spec.noseTipX - 0.55,
  ];
  for (const x of crossXs) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, railZ * 2.15), steelMat);
    cross.position.set(x, 0.31, 0);
    g.add(cross);
  }

  // Floorpan & central driveshaft tunnel
  const floorLen = spec.wheelbaseFront - spec.wheelbaseRear - 0.15;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(floorLen, 0.05, spec.halfWidth * 1.72),
    darkSteel
  );
  floor.position.set((spec.wheelbaseFront + spec.wheelbaseRear) * 0.5, 0.27, 0);
  floor.receiveShadow = true;
  g.add(floor);

  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(floorLen * 0.9, 0.18, 0.26), darkSteel);
  tunnel.position.set((spec.wheelbaseFront + spec.wheelbaseRear) * 0.5 + 0.05, 0.35, 0);
  g.add(tunnel);

  // Front & Rear Axles + Brake Discs/Drums + Coil Springs
  for (const x of [spec.wheelbaseFront, spec.wheelbaseRear]) {
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, spec.halfWidth * 2.02, 16),
      steelMat
    );
    axle.rotation.x = Math.PI / 2;
    axle.position.set(x, 0.36, 0);
    g.add(axle);

    for (const zSign of [-1, 1]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 22), chrome);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(x, 0.36, zSign * (spec.halfWidth - 0.02));
      g.add(drum);

      const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12), jackRed);
      spring.position.set(x, 0.46, zSign * (railZ + 0.06));
      g.add(spring);
    }
  }

  // Front radiator core support
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, spec.halfWidth * 0.95), darkSteel);
  radiator.position.set(spec.noseTipX - 0.48, 0.5, 0);
  g.add(radiator);

  // Red garage jack stands while wheels are unmounted
  if (!hasWheels) {
    for (const [x, z] of [
      [spec.wheelbaseFront - 0.3, railZ + 0.04],
      [spec.wheelbaseFront - 0.3, -(railZ + 0.04)],
      [spec.wheelbaseRear + 0.3, railZ + 0.04],
      [spec.wheelbaseRear + 0.3, -(railZ + 0.04)],
    ]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.22, 4), jackRed);
      base.rotation.y = Math.PI / 4;
      base.position.set(x, 0.11, z);
      g.add(base);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), chrome);
      post.position.set(x, 0.23, z);
      g.add(post);
    }
  }

  return g;
}

/**
 * PIECE 1: Car-Exact Front Nose, Headlamps, Bumper & Selected Grille
 */
export function buildGrilleNoseGroup(
  partId: string,
  paintId: string | null,
  spec: CarBodySpec,
  paintFinish: PaintFinishMode = 'gloss',
  showStripes: boolean = true
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = createBodyMaterial(paintId, spec, paintFinish);
  const stripeMat = createStripeMaterial(paintId, spec, paintFinish);
  const chrome = createChromeMaterial();
  const gold = createGoldMaterial();
  const darkRecess = new THREE.MeshStandardMaterial({ color: 0x070b12, roughness: 0.92, metalness: 0.2 });
  const headGlow = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffd57a,
    emissiveIntensity: 1.45,
    roughness: 0.1,
  });
  headGlow.name = 'headlamp_glow';

  const joinX = spec.wheelbaseFront + 0.44;
  const tipX = spec.noseTipX;
  const w = spec.halfWidth;
  const topY = spec.hoodFrontY;

  // Sculpted car-specific front nose profile
  const noseShape = new THREE.Shape();
  if (spec.archetype === 'dodge_charger' || spec.archetype === 'mustang_boss429') {
    // Aggressive squared-off muscle car shark-nose
    noseShape.moveTo(joinX, 0.3);
    noseShape.lineTo(tipX - 0.04, 0.31);
    noseShape.lineTo(tipX + 0.06, topY - 0.02);
    noseShape.lineTo(tipX - 0.05, topY + 0.04);
    noseShape.lineTo(joinX, topY + 0.08);
  } else if (spec.archetype === 'corvette_c2') {
    // Razor knife-edge Sting Ray prow
    noseShape.moveTo(joinX, 0.31);
    noseShape.lineTo(tipX - 0.16, 0.33);
    noseShape.lineTo(tipX + 0.08, 0.54);
    noseShape.quadraticCurveTo(tipX - 0.14, topY + 0.06, joinX, topY + 0.09);
  } else if (spec.archetype === 'lamborghini_miura') {
    // Ultra-low wedge supercar nose
    noseShape.moveTo(joinX, 0.27);
    noseShape.lineTo(tipX + 0.05, 0.31);
    noseShape.quadraticCurveTo(tipX + 0.02, 0.47, tipX - 0.2, topY + 0.02);
    noseShape.lineTo(joinX, topY + 0.1);
  } else if (spec.archetype === 'jaguar_etype' || spec.archetype === 'toyota_2000gt') {
    // Sleek aircraft teardrop snoot
    noseShape.moveTo(joinX, 0.28);
    noseShape.lineTo(tipX - 0.12, 0.3);
    noseShape.quadraticCurveTo(tipX + 0.12, 0.46, tipX - 0.08, topY);
    noseShape.quadraticCurveTo((joinX + tipX) * 0.5, topY + 0.08, joinX, topY + 0.1);
  } else {
    // Classic rounded European / Roadster nose (300 SL, Aston, Cobra, Ferrari TR, Porsche 356)
    noseShape.moveTo(joinX, 0.29);
    noseShape.lineTo(tipX - 0.1, 0.31);
    noseShape.quadraticCurveTo(tipX + 0.08, 0.48, tipX - 0.04, topY - 0.02);
    noseShape.quadraticCurveTo((joinX + tipX) * 0.5, topY + 0.06, joinX, topY + 0.08);
  }
  noseShape.closePath();

  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: w * 1.88,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.055,
    bevelSegments: 4,
  });
  noseGeo.translate(0, 0, -w * 0.94);
  const noseMesh = new THREE.Mesh(noseGeo, bodyMat);
  noseMesh.castShadow = true;
  noseMesh.receiveShadow = true;
  g.add(noseMesh);

  // Twin racing stripes on nose top when painted & stripes enabled
  if (paintId && showStripes && !spec.hasBumblebeeTailStripe) {
    const stripLen = tipX - joinX - 0.08;
    for (const zOff of [-0.14, 0.14]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(stripLen, 0.018, 0.11), stripeMat);
      strip.position.set((joinX + tipX) * 0.5, topY + 0.05, zOff);
      strip.rotation.z = -0.16;
      g.add(strip);
    }
  }

  // Front Bumper (car-specific: split bumpers on Corvette/Cobra/Ferrari, full wrap on Charger/300SL)
  if (spec.archetype === 'corvette_c2' || spec.archetype === 'shelby_cobra') {
    for (const zSign of [-1, 1]) {
      const splitBump = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, w * 0.62), chrome);
      splitBump.position.set(tipX + 0.07, 0.37, zSign * (w * 0.64));
      g.add(splitBump);
    }
  } else if (spec.archetype !== 'ferrari_250tr' && spec.archetype !== 'lamborghini_miura') {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, w * 2.08), chrome);
    bumper.position.set(tipX + 0.08, 0.36, 0);
    bumper.castShadow = true;
    g.add(bumper);
    for (const zSign of [-1, 1]) {
      const overrider = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.065), chrome);
      overrider.position.set(tipX + 0.1, 0.41, zSign * (w * 0.52));
      g.add(overrider);
    }
  }

  // Mustang Boss 429 Front Chin Spoiler
  if (spec.archetype === 'mustang_boss429') {
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, w * 1.94), darkRecess);
    chin.position.set(tipX - 0.04, 0.25, 0);
    g.add(chin);
  }

  // Car-specific Headlamps
  const lampY = Math.max(0.49, topY - 0.11);
  if (spec.archetype === 'dodge_charger') {
    // Full-width recessed hideaway grille opening with center chrome divider!
    const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, w * 1.84), darkRecess);
    cavity.position.set(tipX + 0.04, 0.57, 0);
    g.add(cavity);
    const chromeSurround = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.27, w * 1.9), chrome);
    chromeSurround.position.set(tipX + 0.02, 0.57, 0);
    g.add(chromeSurround);
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.27, 0.07), chrome);
    divider.position.set(tipX + 0.05, 0.57, 0);
    g.add(divider);
    // Subtle glowing amber hideaway slats
    for (const z of [-0.66, 0.66]) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.26), headGlow);
      slit.position.set(tipX + 0.075, 0.57, z);
      g.add(slit);
    }
  } else if (spec.archetype === 'mustang_boss429') {
    // Quad round Boss 429 headlamps (2 outer + 2 inner amber driving lamps)
    for (const zSign of [-1, 1]) {
      const outerBezel = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 10, 22), chrome);
      outerBezel.rotation.y = Math.PI / 2;
      outerBezel.position.set(tipX + 0.04, 0.59, zSign * (w * 0.78));
      g.add(outerBezel);
      const outerLens = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 18), headGlow);
      outerLens.rotation.z = Math.PI / 2;
      outerLens.position.set(tipX + 0.03, 0.59, zSign * (w * 0.78));
      g.add(outerLens);

      const innerLens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), headGlow);
      innerLens.rotation.z = Math.PI / 2;
      innerLens.position.set(tipX + 0.05, 0.59, zSign * (w * 0.44));
      g.add(innerLens);
    }
  } else if (spec.archetype === 'corvette_c2' || spec.archetype === 'lamborghini_miura') {
    // Hidden pop-up headlamp seams + jewel recessed driving lights
    for (const zSign of [-1, 1]) {
      const podSeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.28), darkRecess);
      podSeam.position.set(tipX - 0.26, topY + 0.015, zSign * (w * 0.66));
      podSeam.rotation.z = -0.22;
      g.add(podSeam);

      const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), headGlow);
      jewel.scale.set(0.55, 0.75, 1.0);
      jewel.position.set(tipX - 0.02, lampY - 0.03, zSign * (w * 0.64));
      g.add(jewel);
    }
  } else {
    // Classic twin round headlamps (with teardrop glass covers on E-Type / DB4 / 2000GT)
    for (const zSign of [-1, 1]) {
      const z = zSign * (w * 0.68);
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.024, 12, 24), chrome);
      bezel.rotation.y = Math.PI / 2;
      bezel.position.set(tipX - 0.03, lampY, z);
      g.add(bezel);

      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.122, 18, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        headGlow
      );
      lens.rotation.z = -Math.PI / 2;
      lens.position.set(tipX - 0.06, lampY, z);
      g.add(lens);

      if (spec.archetype === 'toyota_2000gt') {
        // Signature covered teardrop driving lamps beside grille
        const fogCover = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), headGlow);
        fogCover.position.set(tipX - 0.02, 0.48, zSign * 0.34);
        g.add(fogCover);
      }
    }
  }

  // Grille Opening & Car-Exact Stock Grille OR Custom Upgrade
  const grilleW = spec.archetype === 'dodge_charger' ? w * 1.15 : spec.archetype === 'shelby_cobra' ? 0.92 : 0.84;
  const grilleH = spec.archetype === 'porsche_356' ? 0.14 : 0.25;
  const grilleY = spec.archetype === 'lamborghini_miura' ? 0.39 : 0.52;
  const grilleX = tipX + 0.02;

  if (spec.archetype !== 'dodge_charger') {
    const gFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, grilleH + 0.04, grilleW + 0.05), chrome);
    gFrame.position.set(grilleX - 0.01, grilleY, 0);
    g.add(gFrame);
    const recess = new THREE.Mesh(new THREE.BoxGeometry(0.05, grilleH, grilleW), darkRecess);
    recess.position.set(grilleX + 0.005, grilleY, 0);
    g.add(recess);
  }

  // Custom Upgrade Grilles OR Car-Exact Stock Grille
  if (partId === 'grille_shark_teeth') {
    for (let i = -3; i <= 3; i++) {
      const toothTop = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), chrome);
      toothTop.rotation.x = Math.PI;
      toothTop.position.set(grilleX + 0.05, grilleY + 0.07, i * 0.11);
      g.add(toothTop);
      const toothBot = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 6), chrome);
      toothBot.position.set(grilleX + 0.05, grilleY - 0.07, i * 0.11 + 0.05);
      g.add(toothBot);
    }
  } else if (partId === 'grille_ram_air') {
    for (const z of [-0.24, 0.24]) {
      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.075, 0.22, 18), chrome);
      funnel.rotation.z = Math.PI / 2;
      funnel.position.set(grilleX + 0.07, grilleY + 0.02, z);
      g.add(funnel);
      const inner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 })
      );
      inner.rotation.z = Math.PI / 2;
      inner.position.set(grilleX + 0.16, grilleY + 0.02, z);
      g.add(inner);
    }
  } else if (partId === 'grille_dragon_crest') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, grilleW), gold);
    bar.position.set(grilleX + 0.05, grilleY, 0);
    g.add(bar);
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 24), gold);
    crest.rotation.z = Math.PI / 2;
    crest.position.set(grilleX + 0.06, grilleY, 0);
    g.add(crest);
  } else if (partId === 'grille_bullbar_fog') {
    const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, w * 1.7, 12), chrome);
    hBar.rotation.x = Math.PI / 2;
    hBar.position.set(grilleX + 0.16, grilleY + 0.1, 0);
    g.add(hBar);
    const lBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, w * 1.7, 12), chrome);
    lBar.rotation.x = Math.PI / 2;
    lBar.position.set(grilleX + 0.16, grilleY - 0.1, 0);
    g.add(lBar);
    const fogGlow = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.8 });
    for (const z of [-0.32, 0.32]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.12, 18), chrome);
      pod.rotation.z = Math.PI / 2;
      pod.position.set(grilleX + 0.14, grilleY + 0.18, z);
      g.add(pod);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 18), fogGlow);
      lens.rotation.z = Math.PI / 2;
      lens.position.set(grilleX + 0.2, grilleY + 0.18, z);
      g.add(lens);
    }
  } else {
    // Car-Exact Authentic Stock Grille Pattern!
    if (spec.archetype === 'gullwing_300sl') {
      // Iconic horizontal chrome wing bar + 3-pointed star ring
      const wingBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, grilleW), chrome);
      wingBar.position.set(grilleX + 0.04, grilleY, 0);
      g.add(wingBar);
      const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 10, 24), gold);
      starRing.rotation.y = Math.PI / 2;
      starRing.position.set(grilleX + 0.055, grilleY, 0);
      g.add(starRing);
      for (let k = 0; k < 3; k++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.095, 0.018), gold);
        const ang = (k * Math.PI * 2) / 3;
        spoke.position.set(grilleX + 0.055, grilleY + Math.cos(ang) * 0.045, Math.sin(ang) * 0.045);
        spoke.rotation.x = ang;
        g.add(spoke);
      }
    } else if (spec.archetype === 'aston_db') {
      // Horizontal Aston Martin slatted chrome grille
      for (let i = -2; i <= 2; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, grilleW * 0.96), chrome);
        bar.position.set(grilleX + 0.04, grilleY + i * 0.042, 0);
        g.add(bar);
      }
    } else if (spec.archetype === 'ferrari_250tr' || spec.archetype === 'mustang_boss429') {
      // Egg-crate / Honeycomb grid + central emblem
      for (let i = -4; i <= 4; i++) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.028, grilleH * 0.9, 0.018), chrome);
        vBar.position.set(grilleX + 0.04, grilleY, i * 0.095);
        g.add(vBar);
      }
      for (let j = -1; j <= 1; j++) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, grilleW * 0.95), chrome);
        hBar.position.set(grilleX + 0.04, grilleY + j * 0.065, 0);
        g.add(hBar);
      }
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.07), gold);
      badge.position.set(grilleX + 0.055, grilleY, 0);
      g.add(badge);
    } else if (spec.archetype === 'jaguar_etype') {
      // Horizontal chrome blade across oval nose intake
      const motif = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, grilleW), chrome);
      motif.position.set(grilleX + 0.04, grilleY, 0);
      g.add(motif);
      const growler = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 18), gold);
      growler.rotation.z = Math.PI / 2;
      growler.position.set(grilleX + 0.05, grilleY, 0);
      g.add(growler);
    } else if (spec.archetype === 'shelby_cobra') {
      // Open competition aluminum mesh + lower oil cooler slot
      for (let j = -1; j <= 1; j++) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, grilleW * 0.92), chrome);
        hBar.position.set(grilleX + 0.03, grilleY + j * 0.06, 0);
        g.add(hBar);
      }
      const oilCooler = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.44), darkRecess);
      oilCooler.position.set(grilleX + 0.02, 0.34, 0);
      g.add(oilCooler);
    } else {
      // Classic vertical chrome slats + gold badge
      for (let i = -4; i <= 4; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, grilleH * 0.88, 0.024), chrome);
        slat.position.set(grilleX + 0.04, grilleY, i * 0.09);
        g.add(slat);
      }
      const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 18), gold);
      emblem.rotation.z = Math.PI / 2;
      emblem.position.set(grilleX + 0.05, grilleY, 0);
      g.add(emblem);
    }
  }

  tagSlot(g, 'grille');
  return g;
}

/**
 * PIECE 2: Car-Exact Sculpted Hood, Front Fenders & Engine Assembly
 */
export function buildHoodEngineGroup(
  partId: string,
  paintId: string | null,
  spec: CarBodySpec,
  paintFinish: PaintFinishMode = 'gloss',
  showStripes: boolean = true
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = createBodyMaterial(paintId, spec, paintFinish);
  const stripeMat = createStripeMaterial(paintId, spec, paintFinish);
  const chrome = createChromeMaterial();
  const gold = createGoldMaterial();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 });
  const redCamMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.24 });

  const rearX = spec.roofStartX + 0.24;
  const frontX = spec.wheelbaseFront + 0.5;
  const midX = (rearX + frontX) * 0.5;
  const hoodLen = frontX - rearX;
  const w = spec.halfWidth;

  // Sculpted Hood & Front Fender Deck
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(rearX, 0.52);
  hoodShape.lineTo(frontX, 0.52);
  hoodShape.lineTo(frontX, spec.hoodFrontY + 0.06);
  hoodShape.quadraticCurveTo(midX, spec.hoodRearY + 0.05, rearX, spec.hoodRearY + 0.01);
  hoodShape.closePath();

  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: w * 1.92,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  hoodGeo.translate(0, 0, -w * 0.96);
  const hoodMesh = new THREE.Mesh(hoodGeo, bodyMat);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  g.add(hoodMesh);

  // Car-specific front fender flares & side vents
  for (const zSign of [-1, 1]) {
    const flare = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.058, 10, 26, Math.PI), bodyMat);
    flare.position.set(spec.wheelbaseFront, 0.42, zSign * (w + 0.01));
    g.add(flare);

    if (spec.hasPontoonFenders) {
      // Iconic Ferrari 250 TR sculpted pontoon fender pods!
      const pontoon = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.32), bodyMat);
      pontoon.position.set(spec.wheelbaseFront + 0.04, 0.63, zSign * (w - 0.04));
      pontoon.castShadow = true;
      g.add(pontoon);
    } else if (spec.archetype === 'gullwing_300sl' || spec.archetype === 'aston_db' || spec.archetype === 'corvette_c2') {
      // Signature chrome side fender gills
      for (let v = 0; v < 2; v++) {
        const gill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.026, 0.04), chrome);
        gill.position.set(rearX + 0.22, 0.69 - v * 0.065, zSign * (w + 0.045));
        g.add(gill);
      }
    }
  }

  // Twin Hood Racing Stripes when painted & stripes enabled
  if (paintId && showStripes && !spec.hasBumblebeeTailStripe) {
    for (const zOff of [-0.14, 0.14]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(hoodLen * 0.94, 0.02, 0.11), stripeMat);
      strip.position.set(midX, (spec.hoodFrontY + spec.hoodRearY) * 0.5 + 0.075, zOff);
      strip.rotation.z = -(spec.hoodRearY - spec.hoodFrontY) / hoodLen;
      g.add(strip);
    }
  }

  // Real visible V8/I6/V12 engine block seated underneath hood
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.54), darkMetal);
  block.position.set(midX, 0.54, 0);
  g.add(block);

  const hoodTopY = (spec.hoodFrontY + spec.hoodRearY) * 0.5 + 0.085;

  // Powerplant Upgrade OR Car-Exact Stock Hood Feature!
  if (partId === 'engine_supercharged_v8') {
    const blowerBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.46), chrome);
    blowerBase.position.set(midX, hoodTopY + 0.08, 0);
    blowerBase.castShadow = true;
    g.add(blowerBase);

    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.42), chrome);
    scoop.position.set(midX + 0.04, hoodTopY + 0.25, 0);
    scoop.castShadow = true;
    g.add(scoop);

    for (const z of [-0.12, 0, 0.12]) {
      const butterfly = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14), redCamMat);
      butterfly.rotation.z = Math.PI / 2;
      butterfly.position.set(midX + 0.29, hoodTopY + 0.25, z);
      g.add(butterfly);
    }
  } else if (partId === 'engine_v12_quad') {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.52), darkMetal);
    bay.position.set(midX, hoodTopY + 0.02, 0);
    g.add(bay);
    for (let i = 0; i < 6; i++) {
      for (const z of [-0.14, 0.14]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.15, 12), gold);
        stack.position.set(midX - 0.3 + i * 0.12, hoodTopY + 0.09, z);
        g.add(stack);
      }
    }
  } else if (partId === 'engine_jet_thrusters') {
    const jetGlow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.8 });
    for (const z of [-0.52, 0.52]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.72, 18), chrome);
      pod.rotation.z = Math.PI / 2;
      pod.position.set(midX, hoodTopY + 0.08, z);
      pod.castShadow = true;
      g.add(pod);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 16), gold);
      cone.rotation.z = -Math.PI / 2;
      cone.position.set(midX + 0.4, hoodTopY + 0.08, z);
      g.add(cone);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 10, 20), jetGlow);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(midX - 0.36, hoodTopY + 0.08, z);
      g.add(ring);
    }
  } else if (partId === 'engine_lightning_core') {
    const plasmaMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 2.0,
      roughness: 0.1,
    });
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.09, 24), darkMetal);
    housing.position.set(midX, hoodTopY + 0.04, 0);
    g.add(housing);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.048, 14, 28), plasmaMat);
    torus.rotation.x = Math.PI / 2;
    torus.position.set(midX, hoodTopY + 0.09, 0);
    g.add(torus);
  } else {
    // Car-Exact Authentic Stock Hood Styling!
    if (spec.archetype === 'mustang_boss429') {
      // Iconic giant matte-black functional Boss 429 hood scoop
      const bossScoop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 0.56), darkMetal);
      bossScoop.position.set(midX - 0.04, hoodTopY + 0.04, 0);
      bossScoop.castShadow = true;
      g.add(bossScoop);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.48), chrome);
      mouth.position.set(midX + 0.3, hoodTopY + 0.04, 0);
      g.add(mouth);
    } else if (spec.archetype === 'shelby_cobra') {
      // Riveted forward-facing Cobra 427 hood scoop
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.36), bodyMat);
      scoop.position.set(midX, hoodTopY + 0.03, 0);
      g.add(scoop);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.3), darkMetal);
      mouth.position.set(midX + 0.31, hoodTopY + 0.03, 0);
      g.add(mouth);
    } else if (spec.archetype === 'ferrari_250tr') {
      // Iconic Testa Rossa Red-Head V12 velocity stacks peeking through clear perspex hood blister!
      for (let i = 0; i < 6; i++) {
        for (const z of [-0.11, 0.11]) {
          const trumpet = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.11, 10), chrome);
          trumpet.position.set(midX - 0.24 + i * 0.095, hoodTopY + 0.05, z);
          g.add(trumpet);
        }
      }
      for (const z of [-0.21, 0.21]) {
        const redCam = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.07), redCamMat);
        redCam.position.set(midX, hoodTopY + 0.015, z);
        g.add(redCam);
      }
    } else if (spec.archetype === 'corvette_c2') {
      // Twin 1963 Sting Ray "cookie sheet" chrome hood vents
      for (const z of [-0.26, 0.26]) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.2), chrome);
        vent.position.set(midX + 0.05, hoodTopY + 0.01, z);
        g.add(vent);
      }
    } else if (spec.archetype === 'dodge_charger') {
      // Twin Charger R/T recessed hood scallops with chrome inserts
      for (const z of [-0.32, 0.32]) {
        const scallop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.22), bodyMat);
        scallop.position.set(midX, hoodTopY + 0.015, z);
        g.add(scallop);
        const turnSignal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.07), chrome);
        turnSignal.position.set(midX - 0.32, hoodTopY + 0.03, z);
        g.add(turnSignal);
      }
    } else if (spec.archetype === 'jaguar_etype' || spec.archetype === 'toyota_2000gt') {
      // Long central aerodynamic power dome + twin chrome louvers
      const dome = new THREE.Mesh(new THREE.BoxGeometry(hoodLen * 0.72, 0.065, 0.34), bodyMat);
      dome.position.set(midX, hoodTopY + 0.02, 0);
      g.add(dome);
    } else if (spec.archetype === 'lamborghini_miura') {
      // Miura front clamshell black ventilation slats
      for (const z of [-0.28, 0.28]) {
        const slats = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.24), darkMetal);
        slats.position.set(midX - 0.08, hoodTopY + 0.01, z);
        g.add(slats);
      }
    } else {
      // Classic Gullwing twin hood power domes
      for (const z of [-0.26, 0.26]) {
        const bulge = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.068, 0.23), bodyMat);
        bulge.position.set(midX, hoodTopY + 0.02, z);
        g.add(bulge);
      }
      const ornament = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.035), chrome);
      ornament.position.set(frontX - 0.2, hoodTopY, 0);
      g.add(ornament);
    }
  }

  tagSlot(g, 'engine');
  return g;
}

/**
 * PIECE 3: Car-Exact Doors, Windshield, Roofline (Coupe vs Open Roadster vs Fastback) & Aero
 */
export function buildCabinAeroGroup(
  partId: string,
  paintId: string | null,
  spec: CarBodySpec,
  paintFinish: PaintFinishMode = 'gloss',
  showStripes: boolean = true
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = createBodyMaterial(paintId, spec, paintFinish);
  const stripeMat = createStripeMaterial(paintId, spec, paintFinish);
  const chrome = createChromeMaterial();
  const gold = createGoldMaterial();
  const glass = createGlassMaterial();
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.48, roughness: 0.34 });

  const w = spec.halfWidth;
  const doorFrontX = spec.roofStartX + 0.3;
  const doorRearX = spec.roofEndX - 0.14;
  const doorLen = Math.max(1.1, doorFrontX - doorRearX);
  const doorCenterX = (doorFrontX + doorRearX) * 0.5;

  // Sculpted Left & Right Side Doors + Rocker Panels
  for (const zSign of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(doorLen, 0.54, 0.14), bodyMat);
    door.position.set(doorCenterX, 0.55, zSign * w);
    door.castShadow = true;
    door.receiveShadow = true;
    g.add(door);

    // Miura signature 24k gold lower rocker sills
    if (spec.hasGoldLowerSill) {
      const goldSill = new THREE.Mesh(new THREE.BoxGeometry(doorLen + 0.4, 0.14, 0.16), gold);
      goldSill.position.set(doorCenterX, 0.33, zSign * (w + 0.005));
      g.add(goldSill);
    }

    // Chrome waist trim molding
    const trim = new THREE.Mesh(new THREE.BoxGeometry(doorLen * 0.94, 0.024, 0.028), paintId ? gold : chrome);
    trim.position.set(doorCenterX, 0.74, zSign * (w + 0.075));
    g.add(trim);

    // Door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.036), chrome);
    handle.position.set(doorRearX + 0.32, 0.71, zSign * (w + 0.088));
    g.add(handle);

    // Chrome racing bullet mirror
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.08, 8), chrome);
    stem.position.set(doorFrontX - 0.12, 0.87, zSign * (w + 0.04));
    g.add(stem);
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), chrome);
    mirror.scale.set(1.4, 0.9, 1);
    mirror.position.set(doorFrontX - 0.12, 0.92, zSign * (w + 0.085));
    g.add(mirror);
  }

  // Windshield (Cut-down low speedster/roadster screen OR full coupe windshield)
  const windH = spec.openTop ? (spec.archetype === 'porsche_356' ? 0.28 : 0.34) : 0.5;
  const windY = spec.openTop ? 0.95 : 1.04;
  const windX = spec.roofStartX + 0.12;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.035, windH, w * 1.62), glass);
  windshield.position.set(windX, windY, 0);
  windshield.rotation.z = spec.openTop ? 0.76 : 0.68;
  g.add(windshield);

  // Chrome windshield frame / A-pillars
  for (const zSign of [-1, 1]) {
    const aPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, windH + 0.05, 10),
      spec.openTop ? chrome : bodyMat
    );
    aPillar.position.set(windX, windY, zSign * (w * 0.82));
    aPillar.rotation.z = spec.openTop ? 0.76 : 0.68;
    aPillar.rotation.x = zSign * -0.15;
    g.add(aPillar);
  }

  if (spec.openTop) {
    // Open-Top Roadster Chrome Header Bar + Car-Specific Roadster Fairing/Roll Bar
    const topFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, w * 1.66, 10), chrome);
    topFrame.rotation.x = Math.PI / 2;
    topFrame.position.set(windX - windH * 0.32, windY + windH * 0.34, 0);
    g.add(topFrame);

    if (spec.hasRollBar) {
      // Iconic Shelby Cobra 427 Curved Chrome Driver Roll Bar
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 12, 24, Math.PI), chrome);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(-0.56, 0.88, 0.34);
      g.add(hoop);
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 10), chrome);
      brace.rotation.z = 0.7;
      brace.position.set(-0.74, 0.94, 0.34);
      g.add(brace);
    } else if (spec.archetype === 'ferrari_250tr') {
      // Iconic Ferrari 250 TR Teardrop Headrest Fairing behind driver
      const fairing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), bodyMat);
      fairing.scale.set(2.2, 0.85, 0.88);
      fairing.position.set(-0.88, 0.88, 0.34);
      fairing.castShadow = true;
      g.add(fairing);
    }
  } else {
    // Closed Coupe Roofline, Side Glass & Rear Fastback/Buttress Window
    const roofLen = Math.max(0.75, spec.roofStartX - spec.roofEndX);
    const roofCenterX = (spec.roofStartX + spec.roofEndX) * 0.5;

    const roof = new THREE.Mesh(new THREE.BoxGeometry(roofLen, 0.072, w * 1.44), bodyMat);
    roof.position.set(roofCenterX, spec.roofHeight, 0);
    roof.castShadow = true;
    g.add(roof);

    // Roof racing stripes
    if (paintId && showStripes && !spec.hasBumblebeeTailStripe) {
      for (const zOff of [-0.14, 0.14]) {
        const rStrip = new THREE.Mesh(new THREE.BoxGeometry(roofLen * 0.96, 0.015, 0.11), stripeMat);
        rStrip.position.set(roofCenterX, spec.roofHeight + 0.04, zOff);
        g.add(rStrip);
      }
    }

    // Side window glass + B/C pillars
    for (const zSign of [-1, 1]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(roofLen * 0.92, 0.32, 0.024), glass);
      sideGlass.position.set(roofCenterX, spec.roofHeight - 0.21, zSign * (w * 0.85));
      sideGlass.rotation.x = zSign * -0.22;
      g.add(sideGlass);

      const cPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.5, 10), bodyMat);
      cPillar.position.set(spec.roofEndX - 0.08, spec.roofHeight - 0.22, zSign * (w * 0.82));
      cPillar.rotation.z = -0.62;
      cPillar.rotation.x = zSign * -0.18;
      g.add(cPillar);
    }

    // Rear Window Glass
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.52, w * 1.48), glass);
    rearGlass.position.set(spec.roofEndX - 0.18, spec.roofHeight - 0.21, 0);
    rearGlass.rotation.z = -0.84;
    g.add(rearGlass);

    // CAR-SPECIFIC ICONIC ROOF / REAR GLASS SIGNATURES:
    if (spec.hasSplitRearWindow) {
      // 1963 Corvette Split-Window Center Spine!
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.065, 0.075), bodyMat);
      spine.position.set(spec.roofEndX - 0.22, spec.roofHeight - 0.15, 0);
      spine.rotation.z = 0.58;
      g.add(spine);
    }

    if (spec.hasFlyingButtress) {
      // 1969 Dodge Charger Flying-Buttress Sail Panels!
      for (const zSign of [-1, 1]) {
        const buttressShape = new THREE.Shape();
        buttressShape.moveTo(spec.roofEndX + 0.06, spec.roofHeight);
        buttressShape.lineTo(spec.roofEndX - 0.68, 0.84);
        buttressShape.lineTo(spec.roofEndX - 0.18, 0.84);
        buttressShape.closePath();
        const bGeo = new THREE.ExtrudeGeometry(buttressShape, { depth: 0.09, bevelEnabled: false });
        const bMesh = new THREE.Mesh(bGeo, bodyMat);
        bMesh.position.set(0, 0, zSign * (w * 0.8) - 0.045);
        bMesh.castShadow = true;
        g.add(bMesh);
      }
    }

    if (spec.hasLouvers) {
      // 1971 Lamborghini Miura Matte Black Rear Window Venetian Louvers!
      for (let i = 0; i < 6; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, w * 1.38), carbonMat);
        slat.position.set(spec.roofEndX - 0.08 - i * 0.13, spec.roofHeight - 0.05 - i * 0.055, 0);
        slat.rotation.z = -0.25;
        g.add(slat);
      }
    }
  }

  // Aero Package Upgrades (works seamlessly on top of the exact car cabin!)
  const wingX = spec.tailTipX + 0.34;
  if (partId === 'aero_gt_wing') {
    for (const z of [-0.48, 0.48]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.03), chrome);
      upright.position.set(wingX, spec.tailHeight + 0.22, z);
      g.add(upright);
    }
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, w * 2.02), carbonMat);
    wingBlade.position.set(wingX - 0.03, spec.tailHeight + 0.4, 0);
    wingBlade.rotation.z = 0.12;
    wingBlade.castShadow = true;
    g.add(wingBlade);
    for (const zSign of [-1, 1]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.03), gold);
      endplate.position.set(wingX - 0.03, spec.tailHeight + 0.41, zSign * (w * 1.01));
      g.add(endplate);
    }
  } else if (partId === 'aero_rocket_fins') {
    const rubyGlow = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.5 });
    for (const zSign of [-1, 1]) {
      const finShape = new THREE.Shape();
      finShape.moveTo(spec.roofEndX - 0.25, spec.tailHeight + 0.04);
      finShape.lineTo(spec.tailTipX + 0.08, spec.tailHeight + 0.04);
      finShape.lineTo(spec.tailTipX - 0.04, spec.tailHeight + 0.46);
      finShape.lineTo(spec.roofEndX - 0.65, spec.tailHeight + 0.18);
      finShape.closePath();
      const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 });
      const fin = new THREE.Mesh(finGeo, bodyMat);
      fin.position.set(0, 0, zSign * (w - 0.06) - 0.03);
      fin.castShadow = true;
      g.add(fin);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.24, 14), chrome);
      pod.rotation.z = Math.PI / 2;
      pod.position.set(spec.tailTipX + 0.04, spec.tailHeight + 0.4, zSign * (w - 0.06));
      g.add(pod);
      const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), rubyGlow);
      jewel.position.set(spec.tailTipX - 0.08, spec.tailHeight + 0.4, zSign * (w - 0.06));
      g.add(jewel);
    }
  } else if (partId === 'aero_ducktail') {
    const duck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, w * 1.84), bodyMat);
    duck.position.set(spec.tailTipX + 0.22, spec.tailHeight + 0.08, 0);
    duck.rotation.z = -0.42;
    duck.castShadow = true;
    g.add(duck);
  } else if (partId === 'aero_siren_beacon') {
    const beaconY = spec.openTop ? spec.tailHeight + 0.14 : spec.roofHeight + 0.06;
    const beaconX = spec.openTop ? -0.95 : (spec.roofStartX + spec.roofEndX) * 0.5;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.06, 20), chrome);
    base.position.set(beaconX, beaconY, 0);
    g.add(base);
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.115, 0.15, 20),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.8, transparent: true, opacity: 0.9 })
    );
    dome.position.set(beaconX, beaconY + 0.1, 0);
    g.add(dome);
  } else if (!spec.openTop) {
    // Stock Gullwing / Coupe chrome roof accent
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.022, 0.04), chrome);
    spine.position.set((spec.roofStartX + spec.roofEndX) * 0.5, spec.roofHeight + 0.042, 0);
    g.add(spine);
  }

  tagSlot(g, 'aero');
  return g;
}

/**
 * PIECE 4: Car-Exact Sculpted Rear Tail, Trunk, Taillights, Bumper & Exhaust (with Rev Flame Cones!)
 */
export function buildTailExhaustGroup(
  partId: string,
  paintId: string | null,
  spec: CarBodySpec,
  paintFinish: PaintFinishMode = 'gloss',
  showStripes: boolean = true
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = createBodyMaterial(paintId, spec, paintFinish);
  const stripeMat = createStripeMaterial(paintId, spec, paintFinish);
  const chrome = createChromeMaterial();
  const gold = createGoldMaterial();
  const rubyLight = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 1.5,
    roughness: 0.14,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xf97316,
    emissiveIntensity: 2.6,
    transparent: true,
    opacity: 0.92,
  });

  const joinX = spec.roofEndX - 0.1;
  const tipX = spec.tailTipX;
  const w = spec.halfWidth;
  const tailY = spec.tailHeight;

  // Car-specific rear quarter & deck silhouette
  const tailShape = new THREE.Shape();
  if (spec.archetype === 'dodge_charger' || spec.archetype === 'mustang_boss429') {
    // Muscular flat-deck fastback tail
    tailShape.moveTo(joinX, 0.3);
    tailShape.lineTo(tipX + 0.08, 0.34);
    tailShape.lineTo(tipX, tailY);
    tailShape.lineTo(joinX, tailY + 0.06);
  } else if (spec.archetype === 'corvette_c2') {
    // Boat-tail tapered Sting Ray rear
    tailShape.moveTo(joinX, 0.31);
    tailShape.lineTo(tipX + 0.14, 0.36);
    tailShape.lineTo(tipX - 0.04, tailY - 0.08);
    tailShape.quadraticCurveTo((joinX + tipX) * 0.5, tailY + 0.12, joinX, tailY + 0.14);
  } else {
    // Classic European sculpted rounded rear deck
    tailShape.moveTo(joinX, 0.3);
    tailShape.lineTo(tipX + 0.16, 0.34);
    tailShape.quadraticCurveTo(tipX - 0.06, 0.48, tipX + 0.02, tailY - 0.04);
    tailShape.quadraticCurveTo((joinX + tipX) * 0.5, tailY + 0.12, joinX, tailY + 0.12);
  }
  tailShape.closePath();

  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: w * 1.9,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  tailGeo.translate(0, 0, -w * 0.95);
  const tailMesh = new THREE.Mesh(tailGeo, bodyMat);
  tailMesh.castShadow = true;
  tailMesh.receiveShadow = true;
  g.add(tailMesh);

  // Rear wheel arch flares
  for (const zSign of [-1, 1]) {
    const flare = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.058, 10, 26, Math.PI), bodyMat);
    flare.position.set(spec.wheelbaseRear, 0.42, zSign * (w + 0.01));
    g.add(flare);
  }

  // Rear Stripes (Bumblebee wrap-around tail band for Charger R/T, or twin racing stripes)
  if (paintId && showStripes) {
    if (spec.hasBumblebeeTailStripe) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, w * 2.04), stripeMat);
      band.position.set(tipX + 0.55, 0.58, 0);
      g.add(band);
    } else {
      const deckLen = Math.abs(tipX - joinX) * 0.78;
      for (const zOff of [-0.14, 0.14]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(deckLen, 0.02, 0.11), stripeMat);
        strip.position.set((joinX + tipX) * 0.5 - 0.05, tailY + 0.08, zOff);
        strip.rotation.z = 0.14;
        g.add(strip);
      }
    }
  }

  // CAR-EXACT TAILLIGHTS!
  if (spec.archetype === 'dodge_charger') {
    // Full-width recessed Charger R/T rectangular tail panel
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, w * 1.88), new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 }));
    panel.position.set(tipX - 0.03, 0.62, 0);
    g.add(panel);
    for (const z of [-0.54, 0.54]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.58), rubyLight);
      bar.position.set(tipX - 0.055, 0.62, z);
      g.add(bar);
    }
  } else if (spec.archetype === 'mustang_boss429') {
    // Signature Mustang sequential 3-bar vertical taillights on each side!
    for (const zSign of [-1, 1]) {
      for (let b = 0; b < 3; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.075), rubyLight);
        bar.position.set(tipX - 0.05, 0.61, zSign * (0.42 + b * 0.13));
        g.add(bar);
      }
    }
  } else if (spec.archetype === 'corvette_c2') {
    // Four round twin Sting Ray ruby taillights!
    for (const z of [-0.66, -0.44, 0.44, 0.66]) {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.015, 8, 18), chrome);
      bezel.rotation.y = Math.PI / 2;
      bezel.position.set(tipX - 0.04, 0.58, z);
      g.add(bezel);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16), rubyLight);
      lens.rotation.z = Math.PI / 2;
      lens.position.set(tipX - 0.05, 0.58, z);
      g.add(lens);
    }
  } else {
    // Classic sculpted horizontal ruby taillights with chrome housings
    for (const zSign of [-1, 1]) {
      const z = zSign * (w * 0.68);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.125, 0.27), chrome);
      housing.position.set(tipX - 0.03, 0.6, z);
      g.add(housing);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.22), rubyLight);
      lens.position.set(tipX - 0.06, 0.6, z);
      g.add(lens);
    }
  }

  // Gold Rear License Plate Badge
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.135, 0.34), gold);
  plate.position.set(tipX - 0.055, 0.5, 0);
  g.add(plate);

  // Rear Chrome Bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, w * 2.04), chrome);
  bumper.position.set(tipX - 0.08, 0.36, 0);
  bumper.castShadow = true;
  g.add(bumper);

  // Helper to attach dynamic rev-triggered exhaust flame cones (hidden at idle, flares on Rev!)
  const addRevFlame = (x: number, y: number, z: number, rotZ: number, rotY = 0, alwaysVisible = false) => {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.28, 10), flameMat);
    flame.rotation.z = rotZ;
    flame.rotation.y = rotY;
    flame.position.set(x, y, z);
    flame.name = alwaysVisible ? 'exhaust_flame_always' : 'exhaust_flame_rev';
    if (!alwaysVisible) {
      flame.scale.set(0.01, 0.01, 0.01);
      flame.visible = false;
    }
    g.add(flame);
  };

  // Exhaust Pipe Assemblies (Car-Exact Stock OR Selected Upgrade)
  const useSidePipes = partId === 'exhaust_side_pipes' || (partId === 'exhaust_default_twin' && spec.archetype === 'shelby_cobra');

  if (useSidePipes) {
    for (const zSign of [-1, 1]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.72, 16), chrome);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(-0.08, 0.24, zSign * (w + 0.11));
      pipe.castShadow = true;
      g.add(pipe);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.22, 16), chrome);
      tip.rotation.z = Math.PI / 2;
      tip.rotation.y = zSign * 0.35;
      tip.position.set(-0.96, 0.24, zSign * (w + 0.15));
      g.add(tip);
      addRevFlame(-1.14, 0.24, zSign * (w + 0.22), Math.PI / 2, zSign * 0.35, false);
    }
  } else if (partId === 'exhaust_quad_flame') {
    for (const z of [-0.34, -0.18, 0.18, 0.34]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.42, 14), chrome);
      pipe.rotation.z = Math.PI / 2 - 0.22;
      pipe.position.set(tipX - 0.16, 0.3, z);
      g.add(pipe);
      addRevFlame(tipX - 0.44, 0.36, z, Math.PI / 2 - 0.22, 0, true);
    }
  } else if (partId === 'exhaust_cannon_mega') {
    for (const z of [-0.32, 0.32]) {
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.065, 0.46, 18), chrome);
      cannon.rotation.z = Math.PI / 2;
      cannon.position.set(tipX - 0.18, 0.29, z);
      g.add(cannon);
      addRevFlame(tipX - 0.52, 0.29, z, Math.PI / 2, 0, false);
    }
  } else if (partId === 'exhaust_flowmaster') {
    for (const z of [-0.36, 0.36]) {
      const oval = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.38, 16), chrome);
      oval.scale.set(1, 1, 1.65);
      oval.rotation.z = Math.PI / 2;
      oval.position.set(tipX - 0.14, 0.27, z);
      g.add(oval);
      addRevFlame(tipX - 0.42, 0.27, z, Math.PI / 2, 0, false);
    }
  } else {
    // Car-exact stock tips: Center-mounted twins on E-Type/2000GT, Quad on Miura/TR, Dual outer on others
    const tipZs =
      spec.archetype === 'jaguar_etype' || spec.archetype === 'toyota_2000gt'
        ? [-0.09, 0.09]
        : spec.archetype === 'lamborghini_miura' || spec.archetype === 'ferrari_250tr'
        ? [-0.34, -0.2, 0.2, 0.34]
        : [-0.3, 0.3];

    for (const z of tipZs) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.38, 16), chrome);
      tip.rotation.z = Math.PI / 2;
      tip.position.set(tipX - 0.14, 0.27, z);
      g.add(tip);
      addRevFlame(tipX - 0.42, 0.27, z, Math.PI / 2, 0, false);
    }
  }

  tagSlot(g, 'exhaust');
  return g;
}

/**
 * PIECE 5: Four 3D Wheels & Tires matched to the exact car's wheelbase & track width
 */
export function buildWheelsGroup(partId: string, spec: CarBodySpec): THREE.Group {
  const g = new THREE.Group();
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.88, metalness: 0.05 });
  const chrome = createChromeMaterial();
  const gold = createGoldMaterial();
  const whitewallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const redlineMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });

  const isMud = partId === 'wheels_offroad_mud';
  const isDrag = partId === 'wheels_drag_mags';
  const isGold =
    partId === 'wheels_gold_dayton' ||
    (partId === 'wheels_default_wire' &&
      (spec.archetype === 'lamborghini_miura' || spec.archetype === 'aston_db' || spec.archetype === 'porsche_356'));
  const isWhitewall = partId === 'wheels_whitewall';
  const isMuscleStock =
    partId === 'wheels_default_wire' &&
    (spec.archetype === 'mustang_boss429' || spec.archetype === 'dodge_charger' || spec.archetype === 'shelby_cobra');

  const trackZ = spec.halfWidth + 0.05;
  const positions: [number, number, boolean][] = [
    [spec.wheelbaseFront, trackZ, false],
    [spec.wheelbaseFront, -trackZ, false],
    [spec.wheelbaseRear, trackZ, true],
    [spec.wheelbaseRear, -trackZ, true],
  ];

  for (const [x, z, isRear] of positions) {
    const wheel = new THREE.Group();
    const radius = isMud ? 0.42 : isDrag && isRear ? 0.4 : 0.36;
    const width = isMud ? 0.32 : isDrag && isRear ? 0.34 : 0.23;

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 28), rubberMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    tire.receiveShadow = true;
    wheel.add(tire);

    const sidewall = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.06, 0.068, 12, 28), rubberMat);
    sidewall.position.z = z > 0 ? width * 0.34 : -width * 0.34;
    wheel.add(sidewall);

    const rimMat = isGold ? gold : chrome;
    const faceZ = z > 0 ? width * 0.5 + 0.008 : -(width * 0.5 + 0.008);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, 0.032, 12, 24), rimMat);
    rim.position.z = faceZ;
    wheel.add(rim);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width * 0.72, 22),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.35 })
    );
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);

    if (isWhitewall) {
      const ww = new THREE.Mesh(new THREE.RingGeometry(radius * 0.64, radius * 0.84, 28), whitewallMat);
      ww.position.z = faceZ + (z > 0 ? 0.002 : -0.002);
      if (z < 0) ww.rotation.y = Math.PI;
      wheel.add(ww);
      const rl = new THREE.Mesh(new THREE.RingGeometry(radius * 0.84, radius * 0.88, 28), redlineMat);
      rl.position.z = faceZ + (z > 0 ? 0.003 : -0.003);
      if (z < 0) rl.rotation.y = Math.PI;
      wheel.add(rl);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), chrome);
      cap.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2;
      cap.position.z = faceZ;
      wheel.add(cap);
    } else if (isDrag || isMuscleStock) {
      for (let s = 0; s < 5; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, radius * 1.15, 0.025), rimMat);
        spoke.rotation.z = (s * Math.PI) / 5;
        spoke.position.z = faceZ;
        wheel.add(spoke);
      }
      const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.04, 14), gold);
      centerCap.rotation.x = Math.PI / 2;
      centerCap.position.z = faceZ + (z > 0 ? 0.015 : -0.015);
      wheel.add(centerCap);
    } else if (isMud) {
      for (let t = 0; t < 14; t++) {
        const angle = (t / 14) * Math.PI * 2;
        const lug = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, width * 0.96), rubberMat);
        lug.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        lug.rotation.z = angle + Math.PI / 2;
        wheel.add(lug);
      }
      for (let s = 0; s < 6; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, radius * 1.12, 0.03), gold);
        spoke.rotation.z = (s * Math.PI) / 6;
        spoke.position.z = faceZ;
        wheel.add(spoke);
      }
    } else {
      for (let s = 0; s < 10; s++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, radius * 1.18, 6), rimMat);
        spoke.rotation.z = (s * Math.PI) / 10;
        spoke.position.z = faceZ;
        wheel.add(spoke);
      }
      const spinner = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.07, 12), rimMat);
      spinner.rotation.x = Math.PI / 2;
      spinner.position.z = faceZ + (z > 0 ? 0.025 : -0.025);
      wheel.add(spinner);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.024), rimMat);
      wing.position.z = faceZ + (z > 0 ? 0.05 : -0.05);
      wheel.add(wing);
    }

    wheel.position.set(x, radius, z);
    wheel.name = 'wheel_unit';
    g.add(wheel);
  }

  tagSlot(g, 'wheels');
  return g;
}

/**
 * PIECE 6: Interior Bucket Seats & Center Console
 */
export function buildInteriorGroup(partId: string): THREE.Group {
  const g = new THREE.Group();
  const palette = INTERIOR_COLORS[partId] || INTERIOR_COLORS.interior_default_navy;
  const leatherMat = new THREE.MeshStandardMaterial({ color: palette.main, roughness: 0.62, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.35, metalness: 0.6 });

  const isBench = partId === 'interior_ivory_lounge';

  if (isBench) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 1.32), leatherMat);
    cushion.position.set(-0.22, 0.42, 0);
    g.add(cushion);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 1.32), leatherMat);
    back.position.set(-0.5, 0.72, 0);
    back.rotation.z = 0.2;
    g.add(back);
    const piping = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.34), trimMat);
    piping.position.set(-0.55, 0.99, 0);
    g.add(piping);
  } else {
    for (const z of [-0.36, 0.36]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.13, 0.48), leatherMat);
      cushion.position.set(-0.22, 0.42, z);
      g.add(cushion);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.46), leatherMat);
      back.position.set(-0.48, 0.72, z);
      back.rotation.z = 0.22;
      g.add(back);

      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.24), leatherMat);
      headrest.position.set(-0.56, 1.05, z);
      g.add(headrest);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.08), trimMat);
      stripe.position.set(-0.47, 0.72, z);
      stripe.rotation.z = 0.22;
      g.add(stripe);
    }
  }

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.2), leatherMat);
  consoleBox.position.set(-0.04, 0.46, 0);
  g.add(consoleBox);
  const shifterRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.24, 8), createChromeMaterial());
  shifterRod.position.set(0.16, 0.64, 0);
  shifterRod.rotation.z = -0.15;
  g.add(shifterRod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), trimMat);
  knob.position.set(0.18, 0.76, 0);
  g.add(knob);

  tagSlot(g, 'interior');
  return g;
}

/**
 * PIECE 7: Walnut Dashboard, Smiths Gauges & Steering Wheel
 */
export function buildSteeringDashGroup(partId: string): THREE.Group {
  const g = new THREE.Group();
  const walnut = new THREE.MeshStandardMaterial({ color: 0x5c2e14, roughness: 0.35, metalness: 0.15 });
  const chrome = createChromeMaterial();
  const gold = createGoldMaterial();
  const gaugeFace = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.45 });

  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.44), walnut);
  dash.position.set(0.42, 0.76, 0);
  g.add(dash);

  for (const z of [0.16, 0.34, 0.5]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.01, 8, 16), chrome);
    bezel.rotation.y = Math.PI / 2;
    bezel.position.set(0.255, 0.78, z);
    g.add(bezel);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), gaugeFace);
    dial.rotation.y = -Math.PI / 2;
    dial.position.set(0.252, 0.78, z);
    g.add(dial);
  }

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.36, 12), chrome);
  col.rotation.z = Math.PI / 2 - 0.32;
  col.position.set(0.24, 0.78, 0.35);
  g.add(col);

  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0.08, 0.84, 0.35);
  wheelGroup.rotation.z = -0.32;
  wheelGroup.rotation.y = Math.PI / 2;

  if (partId === 'steering_f1_yoke' || partId === 'steering_flight_yoke') {
    const yokeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.03), yokeMat);
    wheelGroup.add(bar);
    for (const x of [-0.15, 0.15]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), gold);
      grip.position.set(x, 0, 0);
      wheelGroup.add(grip);
    }
  } else {
    const rimMat =
      partId === 'steering_gold_chain'
        ? gold
        : partId === 'steering_banjo_ivory'
        ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
        : walnut;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 10, 24), rimMat);
    wheelGroup.add(rim);
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.15, 0.012), chrome);
      const ang = (s * Math.PI * 2) / 3 + Math.PI / 6;
      sp.position.set(Math.cos(ang) * 0.07, Math.sin(ang) * 0.07, 0);
      sp.rotation.z = ang + Math.PI / 2;
      wheelGroup.add(sp);
    }
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 14), gold);
    horn.rotation.x = Math.PI / 2;
    wheelGroup.add(horn);
  }

  g.add(wheelGroup);
  tagSlot(g, 'steering');
  return g;
}

/**
 * Clickable wireframe holographic ghost zone shaped to the exact car's real dimensions
 */
export function buildGhostZone(slot: CarSlotKey, isActive: boolean, spec: CarBodySpec): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: isActive ? 0xfbbf24 : 0x60a5fa,
    wireframe: true,
    transparent: true,
    opacity: isActive ? 0.56 : 0.24,
  });

  const w = spec.halfWidth;
  if (slot === 'grille') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, w * 1.94), mat);
    m.position.set(spec.noseTipX - 0.28, 0.54, 0);
    g.add(m);
  } else if (slot === 'engine') {
    const frontX = spec.wheelbaseFront + 0.48;
    const rearX = spec.roofStartX + 0.24;
    const m = new THREE.Mesh(new THREE.BoxGeometry(frontX - rearX, 0.4, w * 1.96), mat);
    m.position.set((frontX + rearX) * 0.5, 0.72, 0);
    g.add(m);
  } else if (slot === 'aero') {
    const doors = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.5, w * 2.02), mat);
    doors.position.set(-0.08, 0.58, 0);
    g.add(doors);
    if (!spec.openTop) {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.34, w * 1.52), mat);
      roof.position.set((spec.roofStartX + spec.roofEndX) * 0.5, spec.roofHeight - 0.14, 0);
      g.add(roof);
    }
  } else if (slot === 'exhaust') {
    const joinX = spec.roofEndX - 0.1;
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(spec.tailTipX - joinX), 0.5, w * 1.96), mat);
    m.position.set((joinX + spec.tailTipX) * 0.5, 0.58, 0);
    g.add(m);
  } else if (slot === 'wheels') {
    const trackZ = w + 0.05;
    for (const [x, z] of [
      [spec.wheelbaseFront, trackZ],
      [spec.wheelbaseFront, -trackZ],
      [spec.wheelbaseRear, trackZ],
      [spec.wheelbaseRear, -trackZ],
    ]) {
      const wheelGhost = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.22, 14), mat);
      wheelGhost.rotation.x = Math.PI / 2;
      wheelGhost.position.set(x, 0.36, z);
      g.add(wheelGhost);
    }
  } else if (slot === 'interior') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 1.24), mat);
    m.position.set(-0.28, 0.62, 0);
    g.add(m);
  } else if (slot === 'steering') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 1.36), mat);
    m.position.set(0.32, 0.78, 0);
    g.add(m);
  }

  tagSlot(g, slot);
  return g;
}
