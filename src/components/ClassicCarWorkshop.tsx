import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Profile } from '../types';
import {
  Wrench,
  Sparkles,
  CheckCircle2,
  Lock,
  RotateCcw,
  Flame,
  Car,
  Check,
  Users,
  Crown,
  ArrowRight,
  ArrowUp,
  Trash2,
  Award,
  Gauge,
  Eye,
  Palette,
} from 'lucide-react';
import { sound, resolveCarSoundProfile } from '../utils/sound';
import confetti from 'canvas-confetti';
import { CLASSIC_CARS_COLLECTION, ClassicCarItem } from '../constants/initialData';
import { ClassicCar3DStage, PreviewPartState } from './ClassicCar3DStage';
import { CarPartVisual } from './CarPartVisual';
import {
  PAINT_PALETTE_LIST,
  parseCustomPaintHex,
  getPaintDisplayColors,
  type PaintFinishMode,
} from '../utils/car3dGeometry';

export type CarSlotType =
  | 'wheels'
  | 'engine'
  | 'grille'
  | 'exhaust'
  | 'interior'
  | 'steering'
  | 'aero'
  | 'paint';

export interface CarPartOption {
  id: string;
  name: string;
  slot: CarSlotType;
  cost: number;
  isDefault: boolean;
  icon: string;
  description: string;
  hpBonus: number;
  handlingBonus: number;
  soundEffectText: string;
  quirk: string;
}

export interface PartSlotConfig {
  slot: CarSlotType;
  label: string;
  shortLabel: string;
  icon: string;
  coords: { x: number; y: number };
  defaultOptionId: string;
  options: CarPartOption[];
}

export const WORKSHOP_SLOTS: PartSlotConfig[] = [
  {
    slot: 'engine',
    label: 'Hood & Engine',
    shortLabel: 'Hood',
    icon: '⚙️',
    coords: { x: 25, y: 48 },
    defaultOptionId: 'engine_default_inline6',
    options: [
      {
        id: 'engine_default_inline6',
        name: 'Sculpted Gullwing Hood & 3.0L Inline-6',
        slot: 'engine',
        cost: 0,
        isDefault: true,
        icon: '⚙️',
        description: 'Classic sculpted twin-bulge bonnet with race-tuned 6-cylinder engine underneath.',
        hpBonus: 0,
        handlingBonus: 0,
        soundEffectText: 'Deep Throaty Inline Roar',
        quirk: 'Factory Classic Hood & Engine',
      },
      {
        id: 'engine_supercharged_v8',
        name: 'Hood + Supercharged 427 V8 Blower Scoop',
        slot: 'engine',
        cost: 35,
        isDefault: false,
        icon: '🔥',
        description: 'Sculpted hood crowned with a towering chrome 6-71 supercharger blower & red butterfly valves.',
        hpBonus: 285,
        handlingBonus: 0,
        soundEffectText: 'Supercharger Whine & V8 Thunder',
        quirk: 'Hot Rod Street Terror',
      },
      {
        id: 'engine_v12_quad',
        name: 'Showcase Hood + 6.0L Quad-Cam V12',
        slot: 'engine',
        cost: 40,
        isDefault: false,
        icon: '⚡',
        description: 'Hood with open showcase bay displaying 12 golden V12 intake velocity trumpets.',
        hpBonus: 350,
        handlingBonus: 5,
        soundEffectText: 'High-RPM V12 Symphony',
        quirk: 'Grand Prix Champion',
      },
      {
        id: 'engine_jet_thrusters',
        name: 'Aero Hood + Twin Jet Turbine Pods',
        slot: 'engine',
        cost: 45,
        isDefault: false,
        icon: '🚀',
        description: 'Front hood fitted with twin chrome turbine intake pods & glowing cobalt rings.',
        hpBonus: 520,
        handlingBonus: -5,
        soundEffectText: 'Sonic Jet Whoosh',
        quirk: 'Jet Speed Record',
      },
      {
        id: 'engine_lightning_core',
        name: 'Vented Hood + Lightning Plasma Core',
        slot: 'engine',
        cost: 30,
        isDefault: false,
        icon: '🔋',
        description: 'Sculpted hood featuring a glowing cobalt electromagnetic flux core.',
        hpBonus: 240,
        handlingBonus: 10,
        soundEffectText: 'Electric Arc Hum',
        quirk: 'Futuristic Hyperdrive',
      },
    ],
  },
  {
    slot: 'exhaust',
    label: 'Tail, Rear Deck & Exhaust',
    shortLabel: 'Tail',
    icon: '💨',
    coords: { x: 89, y: 62 },
    defaultOptionId: 'exhaust_default_twin',
    options: [
      {
        id: 'exhaust_default_twin',
        name: 'Fastback Tail, Taillights & Dual Chrome Pipes',
        slot: 'exhaust',
        cost: 0,
        isDefault: true,
        icon: '💨',
        description: 'Complete rear tail section, ruby taillights, chrome bumper, and twin polished pipes.',
        hpBonus: 0,
        handlingBonus: 0,
        soundEffectText: 'Classic Vintage Rasp',
        quirk: 'Concours Rear Tail',
      },
      {
        id: 'exhaust_side_pipes',
        name: 'Rear Tail + Chrome Cobra Side Lake Pipes',
        slot: 'exhaust',
        cost: 25,
        isDefault: false,
        icon: '🔥',
        description: 'Full sculpted rear tail paired with long chrome side-exit pipes along both doors.',
        hpBonus: 35,
        handlingBonus: 0,
        soundEffectText: 'Side-Pipe Ground Shaker',
        quirk: 'Cobra Side Rumble',
      },
      {
        id: 'exhaust_quad_flame',
        name: 'Rear Tail + Quad Flame-Spitting Stingers',
        slot: 'exhaust',
        cost: 35,
        isDefault: false,
        icon: '💥',
        description: 'Sculpted rear tail with four angled chrome stingers and glowing exhaust flames.',
        hpBonus: 50,
        handlingBonus: 0,
        soundEffectText: 'Pop-Pop Flame Backfire',
        quirk: 'Quad Flame Exhaust',
      },
      {
        id: 'exhaust_cannon_mega',
        name: 'Rear Tail + Twin Megaphone Chrome Cannons',
        slot: 'exhaust',
        cost: 30,
        isDefault: false,
        icon: '🎺',
        description: 'Rear tail fitted with twin 5-inch chrome trumpet megaphone exhaust cannons.',
        hpBonus: 40,
        handlingBonus: 0,
        soundEffectText: 'Sub-Bass Thunder',
        quirk: 'Megaphone Thunder',
      },
      {
        id: 'exhaust_flowmaster',
        name: 'Rear Tail + Dual Oval Flowmaster Tips',
        slot: 'exhaust',
        cost: 20,
        isDefault: false,
        icon: '🎵',
        description: 'Sleek fastback tail with wide tuned polished oval sport exhaust tips.',
        hpBonus: 20,
        handlingBonus: 0,
        soundEffectText: 'Velvet Sport Purr',
        quirk: 'Stealth Cruiser',
      },
    ],
  },
  {
    slot: 'grille',
    label: 'Front Nose & Grille',
    shortLabel: 'Nose',
    icon: '✨',
    coords: { x: 10, y: 52 },
    defaultOptionId: 'grille_default_chrome',
    options: [
      {
        id: 'grille_default_chrome',
        name: 'Classic Nose, Headlamps & Chrome Grille',
        slot: 'grille',
        cost: 0,
        isDefault: true,
        icon: '✨',
        description: 'Curved front nose cone, glowing vintage headlamps, chrome bumper & vertical grille.',
        hpBonus: 0,
        handlingBonus: 0,
        soundEffectText: 'Showroom Airflow',
        quirk: 'Concours Front End',
      },
      {
        id: 'grille_shark_teeth',
        name: 'Front Nose + Shark-Mouth Chrome Fangs',
        slot: 'grille',
        cost: 20,
        isDefault: false,
        icon: '🦈',
        description: 'Sculpted nose with aggressive billet chrome shark teeth in the grille opening.',
        hpBonus: 5,
        handlingBonus: 0,
        soundEffectText: 'Predatory Gulp',
        quirk: 'Hot Rod Attitude',
      },
      {
        id: 'grille_ram_air',
        name: 'Front Nose + Twin Ram-Air Intake Funnels',
        slot: 'grille',
        cost: 25,
        isDefault: false,
        icon: '🌪️',
        description: 'Forward-facing chrome velocity funnels forcing cold air into the engine.',
        hpBonus: 25,
        handlingBonus: 0,
        soundEffectText: 'Induction Whoosh',
        quirk: 'Forced Air Velocity',
      },
      {
        id: 'grille_dragon_crest',
        name: 'Front Nose + 24K Gold Dragon Medallion',
        slot: 'grille',
        cost: 25,
        isDefault: false,
        icon: '🐉',
        description: 'Polished front nose featuring the golden dragon emblem in the radiator grille.',
        hpBonus: 10,
        handlingBonus: 5,
        soundEffectText: 'Dragon Purr',
        quirk: 'Signature Gold Crest',
      },
      {
        id: 'grille_bullbar_fog',
        name: 'Front Nose + Rally Bull-Bar & Fog Lights',
        slot: 'grille',
        cost: 20,
        isDefault: false,
        icon: '🔦',
        description: 'Tubular chrome rally push-bar with twin amber halogen floodlight pods.',
        hpBonus: 0,
        handlingBonus: 5,
        soundEffectText: 'Rally Beam Click',
        quirk: 'Night Rally Armor',
      },
    ],
  },
  {
    slot: 'aero',
    label: 'Doors, Roof & Aero',
    shortLabel: 'Doors & Roof',
    icon: '🚘',
    coords: { x: 58, y: 26 },
    defaultOptionId: 'aero_default_fins',
    options: [
      {
        id: 'aero_default_fins',
        name: 'Gullwing Doors, Glass Canopy & Chrome Trim',
        slot: 'aero',
        cost: 0,
        isDefault: true,
        icon: '🚘',
        description: 'Left & right doors, curved windshield, coupe roof, side mirrors, and swept trim.',
        hpBonus: 0,
        handlingBonus: 15,
        soundEffectText: 'Clean Slipstream',
        quirk: 'Golden-Age Coupe',
      },
      {
        id: 'aero_gt_wing',
        name: 'Doors & Roof + High-Rise Carbon GT Wing',
        slot: 'aero',
        cost: 25,
        isDefault: false,
        icon: '🦅',
        description: 'Complete cabin coachwork paired with a towering carbon fiber rear GT racing wing.',
        hpBonus: 0,
        handlingBonus: 40,
        soundEffectText: 'Track Downforce',
        quirk: 'Circuit Track Monster',
      },
      {
        id: 'aero_rocket_fins',
        name: 'Doors & Roof + 1950s Chrome Rocket Tailfins',
        slot: 'aero',
        cost: 30,
        isDefault: false,
        icon: '🚀',
        description: 'Complete cabin plus skyward-swept chrome jet-age tailfins with ruby tips.',
        hpBonus: 10,
        handlingBonus: 20,
        soundEffectText: 'Rocket Slipstream',
        quirk: 'Space-Age Classic',
      },
      {
        id: 'aero_ducktail',
        name: 'Doors & Roof + Carrera Ducktail Spoiler',
        slot: 'aero',
        cost: 20,
        isDefault: false,
        icon: '🦆',
        description: 'Complete cabin coachwork with a molded European sport ducktail rear lip.',
        hpBonus: 5,
        handlingBonus: 25,
        soundEffectText: 'Wind Deflection',
        quirk: 'Sport Classic',
      },
      {
        id: 'aero_siren_beacon',
        name: 'Doors & Roof + Gold Rooftop Pursuit Beacon',
        slot: 'aero',
        cost: 25,
        isDefault: false,
        icon: '🚨',
        description: 'Complete cabin topped with a glowing vintage gold rooftop pursuit beacon.',
        hpBonus: 0,
        handlingBonus: 5,
        soundEffectText: 'Beacon Flash',
        quirk: 'Vintage Escort Car',
      },
    ],
  },
  {
    slot: 'wheels',
    label: 'Wheels & Tires',
    shortLabel: 'Wheels',
    icon: '🛞',
    coords: { x: 23, y: 64 },
    defaultOptionId: 'wheels_default_wire',
    options: [
      {
        id: 'wheels_default_wire',
        name: '72-Spoke Chrome Knock-Off Wire Wheels',
        slot: 'wheels',
        cost: 0,
        isDefault: true,
        icon: '🛞',
        description: 'Classic chrome wire rims with central knock-off spinners & vintage radial tires.',
        hpBonus: 0,
        handlingBonus: 20,
        soundEffectText: 'Grip & Tire Hum',
        quirk: 'Showroom Classic',
      },
      {
        id: 'wheels_whitewall',
        name: 'Redline Whitewall Tires & Chrome Caps',
        slot: 'wheels',
        cost: 15,
        isDefault: false,
        icon: '⚪',
        description: '1950s boulevard whitewall tires with redline stripes and chrome moon caps.',
        hpBonus: 0,
        handlingBonus: 15,
        soundEffectText: 'Smooth Boulevard Cruise',
        quirk: '1950s Cruiser',
      },
      {
        id: 'wheels_drag_mags',
        name: '5-Spoke Drag Mags & Wide Rear Slicks',
        slot: 'wheels',
        cost: 25,
        isDefault: false,
        icon: '🏁',
        description: 'Deep-dish 5-spoke racing wheels wrapped in extra-wide rear drag slicks.',
        hpBonus: 15,
        handlingBonus: 35,
        soundEffectText: 'Burnout Squeal',
        quirk: 'Drag Strip Champion',
      },
      {
        id: 'wheels_offroad_mud',
        name: 'Oversized 35" Mudder Off-Road Tires',
        slot: 'wheels',
        cost: 30,
        isDefault: false,
        icon: '🚜',
        description: 'Chunky deep-tread off-road tires mounted on gold-spoke beadlock rims.',
        hpBonus: 5,
        handlingBonus: 10,
        soundEffectText: 'Deep Mud Churn',
        quirk: 'Wild Monster Swap',
      },
      {
        id: 'wheels_gold_dayton',
        name: '18K Gold Knock-Off Wire Rims',
        slot: 'wheels',
        cost: 35,
        isDefault: false,
        icon: '✨',
        description: 'Triple gold-plated wire rims with matching 18K gold knock-off spinners.',
        hpBonus: 10,
        handlingBonus: 25,
        soundEffectText: 'Gold Shimmer',
        quirk: 'Ultimate Concours Bling',
      },
    ],
  },
  {
    slot: 'interior',
    label: 'Interior Seats',
    shortLabel: 'Seats',
    icon: '🛋️',
    coords: { x: 53, y: 46 },
    defaultOptionId: 'interior_default_navy',
    options: [
      {
        id: 'interior_default_navy',
        name: 'Midnight Navy Leather Buckets & Console',
        slot: 'interior',
        cost: 0,
        isDefault: true,
        icon: '🛋️',
        description: 'Hand-stitched midnight navy bucket seats with gold trim and center shifter.',
        hpBonus: 0,
        handlingBonus: 10,
        soundEffectText: 'Luxury Silence',
        quirk: 'Classic Luxury',
      },
      {
        id: 'interior_ruby_racing',
        name: 'Ruby Red Quilted Racing Buckets',
        slot: 'interior',
        cost: 20,
        isDefault: false,
        icon: '🏎️',
        description: 'Deep-bolster crimson racing seats with gold harness stripes.',
        hpBonus: 0,
        handlingBonus: 25,
        soundEffectText: 'Cockpit Click-In',
        quirk: 'G-Force Grip',
      },
      {
        id: 'interior_ivory_lounge',
        name: 'Ivory White Boulevard Lounge Bench',
        slot: 'interior',
        cost: 20,
        isDefault: false,
        icon: '🪑',
        description: 'Wide pearlescent ivory continuous bench seat with gold piping.',
        hpBonus: 0,
        handlingBonus: 5,
        soundEffectText: 'Plush Cushion',
        quirk: 'Cruiser Comfort',
      },
      {
        id: 'interior_gold_throne',
        name: 'Royal 24K Gold Captain Seats',
        slot: 'interior',
        cost: 30,
        isDefault: false,
        icon: '👑',
        description: 'Plush golden velvet high-back captain seats with cream trim.',
        hpBonus: 0,
        handlingBonus: 5,
        soundEffectText: 'Royal Cushion',
        quirk: 'King of the Garage',
      },
      {
        id: 'interior_flight_sim',
        name: 'Aviation Titanium Cockpit Seats',
        slot: 'interior',
        cost: 25,
        isDefault: false,
        icon: '✈️',
        description: 'Fighter-jet slate seats accented with glowing cyan cockpit trim.',
        hpBonus: 5,
        handlingBonus: 20,
        soundEffectText: 'Avionics Hum',
        quirk: 'Fighter Pilot',
      },
    ],
  },
  {
    slot: 'steering',
    label: 'Steering & Dash',
    shortLabel: 'Steering',
    icon: '🎯',
    coords: { x: 43, y: 38 },
    defaultOptionId: 'steering_default_wood',
    options: [
      {
        id: 'steering_default_wood',
        name: 'Walnut Dash, Smiths Dials & Woodrim Wheel',
        slot: 'steering',
        cost: 0,
        isDefault: true,
        icon: '🎯',
        description: 'Hand-rubbed mahogany steering wheel paired with glowing analog Smiths gauges.',
        hpBonus: 0,
        handlingBonus: 15,
        soundEffectText: 'Firm Road Feel',
        quirk: 'Grand Touring Heritage',
      },
      {
        id: 'steering_gold_chain',
        name: 'Walnut Dash + 18K Gold Chain Wheel',
        slot: 'steering',
        cost: 25,
        isDefault: false,
        icon: '⛓️',
        description: 'Mirror-dipped 18K gold custom steering rim with chrome spokes.',
        hpBonus: 0,
        handlingBonus: 10,
        soundEffectText: 'Metal Clink',
        quirk: 'Custom Hot Rod Wheel',
      },
      {
        id: 'steering_f1_yoke',
        name: 'Carbon Formula 1 Butterfly Yoke',
        slot: 'steering',
        cost: 25,
        isDefault: false,
        icon: '🎮',
        description: 'Motorsport carbon steering yoke with gold side grips.',
        hpBonus: 5,
        handlingBonus: 30,
        soundEffectText: 'Paddle Shift Click',
        quirk: 'Grand Prix Precision',
      },
      {
        id: 'steering_banjo_ivory',
        name: 'Art Deco Ivory Banjo Steering Wheel',
        slot: 'steering',
        cost: 20,
        isDefault: false,
        icon: '🪕',
        description: 'Classic pearl-ivory rim with bright chrome spokes and gold horn cap.',
        hpBonus: 0,
        handlingBonus: 15,
        soundEffectText: 'Classic Horn Tap',
        quirk: '1940s Art Deco',
      },
      {
        id: 'steering_flight_yoke',
        name: 'Aviator Dual-Grip Control Yoke',
        slot: 'steering',
        cost: 25,
        isDefault: false,
        icon: '🛫',
        description: 'Twin-handle aircraft control yoke mounted to the classic dashboard.',
        hpBonus: 0,
        handlingBonus: 20,
        soundEffectText: 'Flight Trim Response',
        quirk: 'Pilot Controls',
      },
    ],
  },
  {
    slot: 'paint',
    label: 'Paint & Concours Colors',
    shortLabel: 'Paint',
    icon: '🎨',
    coords: { x: 70, y: 44 },
    defaultOptionId: 'paint_factory_showroom',
    options: PAINT_PALETTE_LIST.map((palette) => ({
      id: palette.id,
      name: palette.name,
      slot: 'paint' as CarSlotType,
      cost: 0,
      isDefault: true,
      icon: '🎨',
      description:
        palette.id === 'paint_factory_showroom'
          ? 'Authentic showroom factory lacquer matched to this classic car.'
          : `Showroom ${palette.name} multi-layer lacquer with matching contrast racing stripes.`,
      hpBonus: 0,
      handlingBonus: 0,
      soundEffectText: 'Concours Polish',
      quirk: palette.shortName,
    })),
  },
];

export const findPartOptionById = (partId: string): CarPartOption | undefined => {
  for (const slot of WORKSHOP_SLOTS) {
    const found = slot.options.find((opt) => opt.id === partId);
    if (found) return found;
  }
  return undefined;
};

// Compatibility export used by RewardsStore.tsx
export const WORKSHOP_PARTS = WORKSHOP_SLOTS.map((s) => ({
  id: s.defaultOptionId,
  name: s.options[0].name,
  category: s.slot as any,
  cost: 25,
  icon: s.icon,
  description: s.options[0].description,
  benefit: `+${s.options[0].handlingBonus} Handling`,
  visualPosition: s.coords,
}));

const EMPTY_BUILD: Record<CarSlotType, string | null> = {
  wheels: null,
  engine: null,
  grille: null,
  exhaust: null,
  interior: null,
  steering: null,
  aero: null,
  paint: null,
};

interface ClassicCarWorkshopProps {
  activeProfile: Profile;
  isParentAccount?: boolean;
  profiles?: Profile[];
  inspectedChildId?: string;
  onSelectChildId?: (kidId: string) => void;
  onDeductPoints: (points: number, reason: string, targetProfileId?: string) => void;
  onSwitchToChores: () => void;
  onAwardBonusPoints?: (kidId: string, amount: number, reason: string) => void;
}

const BUILDABLE_CARS = CLASSIC_CARS_COLLECTION.filter((c) => c.id !== 'classic_cockpit_interior');

export const ClassicCarWorkshop: React.FC<ClassicCarWorkshopProps> = ({
  activeProfile,
  isParentAccount = false,
  profiles = [],
  inspectedChildId,
  onSelectChildId,
  onDeductPoints,
  onSwitchToChores,
  onAwardBonusPoints,
}) => {
  // Strictly require BOTH a parent household account AND an active parent profile
  const canManageAsParent = Boolean(isParentAccount && activeProfile.role === 'parent');
  const managedChildren = useMemo(
    () => profiles.filter((p) => p.role === 'child'),
    [profiles]
  );

  const [selectedChildId, setSelectedChildId] = useState<string>(() => {
    return inspectedChildId || managedChildren[0]?.id || activeProfile.id;
  });

  useEffect(() => {
    if (inspectedChildId && managedChildren.some((c) => c.id === inspectedChildId)) {
      setSelectedChildId(inspectedChildId);
    } else if (managedChildren.length > 0 && !managedChildren.some((c) => c.id === selectedChildId)) {
      setSelectedChildId(managedChildren[0].id);
    }
  }, [inspectedChildId, managedChildren, selectedChildId]);

  const activeChild =
    managedChildren.find((c) => c.id === selectedChildId) ||
    managedChildren[0] ||
    activeProfile;

  // Parent inspects selected child's stable without logging out of Parent account
  const workbenchOwner = canManageAsParent ? activeChild : activeProfile;

  const [targetCarId, setTargetCarId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`choresnap_workshop_target_${workbenchOwner.id}`);
      if (saved && BUILDABLE_CARS.some((c) => c.id === saved)) return saved;
    } catch {}
    if (workbenchOwner.targetCarId && BUILDABLE_CARS.some((c) => c.id === workbenchOwner.targetCarId)) {
      return workbenchOwner.targetCarId;
    }
    return 'mercedes_300sl_1957';
  });

  const [equippedParts, setEquippedParts] = useState<Record<CarSlotType, string | null>>(() => {
    try {
      const savedCar = localStorage.getItem(`choresnap_workshop_target_${workbenchOwner.id}`);
      const carId = savedCar || workbenchOwner.targetCarId || 'mercedes_300sl_1957';
      const raw =
        localStorage.getItem(`choresnap_workshop_equipped_${workbenchOwner.id}_${carId}`) ||
        localStorage.getItem(`choresnap_workshop_equipped_${workbenchOwner.id}`);
      if (raw) return { ...EMPTY_BUILD, ...JSON.parse(raw) };
    } catch {}
    return { ...EMPTY_BUILD };
  });

  const [unlockedPartIds, setUnlockedPartIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`choresnap_workshop_unlocked_${workbenchOwner.id}`);
      if (raw) return JSON.parse(raw);
    } catch {}
    return WORKSHOP_SLOTS.map((s) => s.defaultOptionId);
  });

  const [selectedSlot, setSelectedSlot] = useState<CarSlotType>('engine');
  const [previewPart, setPreviewPart] = useState<PreviewPartState | null>(null);
  const [paintFinish, setPaintFinish] = useState<PaintFinishMode>(() => {
    try {
      const saved = localStorage.getItem(`choresnap_workshop_finish_${workbenchOwner.id}_${targetCarId}`);
      if (saved === 'gloss' || saved === 'pearl' || saved === 'matte') return saved;
    } catch {}
    return 'gloss';
  });
  const [showStripes, setShowStripes] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(`choresnap_workshop_stripes_${workbenchOwner.id}_${targetCarId}`);
      if (saved === 'false') return false;
    } catch {}
    return true;
  });
  const [revTrigger, setRevTrigger] = useState<number>(0);
  const [isRevving, setIsRevving] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const revTimeoutRef = useRef<number | null>(null);

  const scrollTo3DCarOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      stageContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const showBanner = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  // Stop engine rev cleanly on unmount
  useEffect(() => {
    return () => {
      sound.stopEngineRev();
      if (revTimeoutRef.current) window.clearTimeout(revTimeoutRef.current);
    };
  }, []);

  // Reload saved car & equipped parts whenever workbenchOwner switches
  useEffect(() => {
    try {
      const savedCar = localStorage.getItem(`choresnap_workshop_target_${workbenchOwner.id}`);
      const candidate = savedCar || workbenchOwner.targetCarId || 'mercedes_300sl_1957';
      const carId = BUILDABLE_CARS.some((c) => c.id === candidate) ? candidate : 'mercedes_300sl_1957';
      setTargetCarId(carId);

      const savedEquipped =
        localStorage.getItem(`choresnap_workshop_equipped_${workbenchOwner.id}_${carId}`) ||
        localStorage.getItem(`choresnap_workshop_equipped_${workbenchOwner.id}`);
      if (savedEquipped) {
        setEquippedParts({ ...EMPTY_BUILD, ...JSON.parse(savedEquipped) });
      } else {
        setEquippedParts({ ...EMPTY_BUILD });
      }

      const savedUnlocked = localStorage.getItem(`choresnap_workshop_unlocked_${workbenchOwner.id}`);
      if (savedUnlocked) {
        setUnlockedPartIds(JSON.parse(savedUnlocked));
      } else {
        setUnlockedPartIds(WORKSHOP_SLOTS.map((s) => s.defaultOptionId));
      }
    } catch {}
    setPreviewPart(null);
  }, [workbenchOwner.id, workbenchOwner.targetCarId]);

  useEffect(() => {
    try {
      localStorage.setItem(`choresnap_workshop_target_${workbenchOwner.id}`, targetCarId);
    } catch {}
  }, [targetCarId, workbenchOwner.id]);

  useEffect(() => {
    try {
      localStorage.setItem(
        `choresnap_workshop_equipped_${workbenchOwner.id}_${targetCarId}`,
        JSON.stringify(equippedParts)
      );
      localStorage.setItem(
        `choresnap_workshop_equipped_${workbenchOwner.id}`,
        JSON.stringify(equippedParts)
      );
    } catch {}
  }, [equippedParts, targetCarId, workbenchOwner.id]);

  useEffect(() => {
    try {
      localStorage.setItem(
        `choresnap_workshop_unlocked_${workbenchOwner.id}`,
        JSON.stringify(unlockedPartIds)
      );
    } catch {}
  }, [unlockedPartIds, workbenchOwner.id]);

  useEffect(() => {
    try {
      const savedFinish = localStorage.getItem(`choresnap_workshop_finish_${workbenchOwner.id}_${targetCarId}`);
      setPaintFinish(savedFinish === 'pearl' || savedFinish === 'matte' ? savedFinish : 'gloss');
      const savedStripes = localStorage.getItem(`choresnap_workshop_stripes_${workbenchOwner.id}_${targetCarId}`);
      setShowStripes(savedStripes !== 'false');
    } catch {}
  }, [workbenchOwner.id, targetCarId]);

  useEffect(() => {
    try {
      localStorage.setItem(`choresnap_workshop_finish_${workbenchOwner.id}_${targetCarId}`, paintFinish);
      localStorage.setItem(`choresnap_workshop_stripes_${workbenchOwner.id}_${targetCarId}`, String(showStripes));
    } catch {}
  }, [paintFinish, showStripes, workbenchOwner.id, targetCarId]);

  const currentCar: ClassicCarItem =
    BUILDABLE_CARS.find((c) => c.id === targetCarId) || BUILDABLE_CARS[0];

  const carSoundProfile = useMemo(() => resolveCarSoundProfile(currentCar.id), [currentCar.id]);

  // Resolve car-authentic factory part name for the free stock piece in each slot
  const getCarSpecificPartName = (opt: CarPartOption): string => {
    if (!opt.isDefault) return opt.name;
    const match = currentCar.partsList?.find((p) => p.slot === opt.slot);
    if (match?.name) {
      return `${match.name} (Factory Stock)`;
    }
    return opt.name;
  };

  const mountedCount = Object.values(equippedParts).filter(Boolean).length;
  const buildPercent = Math.round((mountedCount / WORKSHOP_SLOTS.length) * 100);

  const totalHorsepower = useMemo(() => {
    const baseHpMatch = currentCar.horsepower.match(/\d+/);
    const baseHp = baseHpMatch ? parseInt(baseHpMatch[0], 10) : 215;
    let hp = equippedParts.engine ? baseHp : 0;
    Object.values(equippedParts).forEach((partId) => {
      if (!partId) return;
      const opt = findPartOptionById(partId);
      if (opt) hp += opt.hpBonus;
    });
    return hp;
  }, [equippedParts, currentCar.horsepower]);

  const handleSelectTargetCar = (carId: string) => {
    sound.stopEngineRev();
    setIsRevving(false);
    setPreviewPart(null);
    setTargetCarId(carId);
    try {
      const saved = localStorage.getItem(`choresnap_workshop_equipped_${workbenchOwner.id}_${carId}`);
      setEquippedParts(saved ? { ...EMPTY_BUILD, ...JSON.parse(saved) } : { ...EMPTY_BUILD });
    } catch {
      setEquippedParts({ ...EMPTY_BUILD });
    }
    sound.playApprovalFanfare();
  };

  const handleInstallOrUnlock = (option: CarPartOption) => {
    const isUnlocked = option.isDefault || unlockedPartIds.includes(option.id);
    const prevMounted = mountedCount;
    const displayName = getCarSpecificPartName(option);

    if (!isUnlocked) {
      if (workbenchOwner.points < option.cost) {
        showBanner(`Need ${option.cost - workbenchOwner.points} more Dragon Points to unlock ${displayName}.`);
        return;
      }
      onDeductPoints(option.cost, `Unlocked ${displayName}`, workbenchOwner.id);
      setUnlockedPartIds((prev) => (prev.includes(option.id) ? prev : [...prev, option.id]));
    }

    const nextEquipped = {
      ...equippedParts,
      [option.slot]: option.id,
    };
    setEquippedParts(nextEquipped);
    setPreviewPart(null);
    sound.playApprovalFanfare();

    const nextCount = Object.values(nextEquipped).filter(Boolean).length;
    if (nextCount === WORKSHOP_SLOTS.length && prevMounted < WORKSHOP_SLOTS.length) {
      showBanner(`All 8/8 pieces bolted on! Twirl and rev your finished ${currentCar.year} ${currentCar.name}!`);
      try {
        confetti({
          particleCount: 100,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#D4AF37', '#FDE047', '#38BDF8', '#FFFFFF'],
        });
      } catch {}
    } else {
      showBanner(`Bolted on ${displayName}!`);
    }

    scrollTo3DCarOnMobile();
  };

  const handleRemoveSlotPiece = (slot: CarSlotType) => {
    if (!equippedParts[slot]) return;
    if (slot === 'engine' && isRevving) {
      sound.stopEngineRev();
      setIsRevving(false);
    }
    setEquippedParts((prev) => ({ ...prev, [slot]: null }));
    setPreviewPart(null);
    showBanner(`Removed ${WORKSHOP_SLOTS.find((s) => s.slot === slot)?.label || slot} so you can reassemble it.`);
  };

  const handleStripToFrame = () => {
    sound.stopEngineRev();
    setIsRevving(false);
    setPreviewPart(null);
    setEquippedParts({ ...EMPTY_BUILD });
    setSelectedSlot('engine');
    showBanner(`Stripped ${currentCar.name} to bare steel chassis! Tap pieces below to bolt them on.`);
  };

  const handleRevEngine = () => {
    if (isRevving) {
      sound.stopEngineRev();
      if (revTimeoutRef.current) window.clearTimeout(revTimeoutRef.current);
      setIsRevving(false);
      return;
    }

    if (!equippedParts.engine) {
      setSelectedSlot('engine');
      const stockEngine = WORKSHOP_SLOTS.find((s) => s.slot === 'engine')?.options[0];
      if (stockEngine) {
        setPreviewPart({
          slot: 'engine',
          partId: stockEngine.id,
          isLocked: false,
          label: getCarSpecificPartName(stockEngine),
        });
      }
      showBanner(`Bolt on the ${carSoundProfile.engineType} Hood & Engine first — then tap Rev Engine to hear it roar!`);
      return;
    }

    if (revTimeoutRef.current) window.clearTimeout(revTimeoutRef.current);
    setIsRevving(true);
    setRevTrigger((n) => n + 1);

    const revSession = sound.playEngineRevForCar(currentCar.id, () => {
      setIsRevving(false);
    });

    // Safety fallback timeout in case browser audio doesn't emit onended
    const fallbackMs = Math.max(2200, Math.min(8500, revSession.durationMs || 4200));
    revTimeoutRef.current = window.setTimeout(() => {
      setIsRevving(false);
    }, fallbackMs);

    showBanner(
      `Revving ${totalHorsepower} HP ${carSoundProfile.engineType} (${carSoundProfile.label})!`
    );
  };

  const handleHonkHorn = () => {
    sound.playClassicHorn();
  };

  const activeSlotConfig =
    WORKSHOP_SLOTS.find((s) => s.slot === selectedSlot) || WORKSHOP_SLOTS[0];
  const equippedInActiveSlot = equippedParts[selectedSlot];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-amber-500/20">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-400 block">
            Exact-Model 3D Classic Assembly &amp; 360° Showroom
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-serif mt-0.5">
            {canManageAsParent && managedChildren.length > 0
              ? `${workbenchOwner.name}'s 3D Car Workshop`
              : '3D Classic Car Workshop'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Build the exact {currentCar.year} {currentCar.name} — preview each real piece on the car, bolt it on, twirl 360°, and rev the engine.
          </p>
        </div>

        {/* Points & Build Status */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-lg bg-[#0B1B30] border border-amber-500/30 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
              {workbenchOwner.points} DP
            </span>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-[#0B1B30] border border-amber-500/25 flex items-center gap-2">
            <Gauge className="w-4 h-4 text-cyan-300" />
            <span className="text-xs font-mono font-bold text-white tabular-nums">
              {totalHorsepower} HP
            </span>
          </div>

          <button
            type="button"
            onClick={handleStripToFrame}
            className="px-3 py-1.5 rounded-lg bg-[#0B1B30] hover:bg-[#122947] border border-amber-500/25 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Take apart all pieces and build from the bare frame"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Rebuild from Frame</span>
          </button>
        </div>
      </div>

      {/* Parent-Only Multi-Child Stable Switcher (Strictly hidden from children; +25 DP requires Mom's PIN) */}
      {canManageAsParent && managedChildren.length > 0 && (
        <div className="p-3 rounded-xl bg-[#0B1B30] border border-amber-500/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mr-1">
              <Users className="w-3.5 h-3.5" />
              Inspect Child&apos;s 3D Car:
            </span>
            {managedChildren.map((kid) => {
              const isSelected = kid.id === workbenchOwner.id;
              return (
                <button
                  key={kid.id}
                  type="button"
                  onClick={() => {
                    setSelectedChildId(kid.id);
                    onSelectChildId?.(kid.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#071324] text-slate-300 hover:text-white border border-amber-500/20'
                  }`}
                >
                  <span>{kid.avatar}</span>
                  <span>{kid.name}</span>
                  <span className="font-mono text-[10px] opacity-80">({kid.points} DP)</span>
                </button>
              );
            })}
          </div>

          {onAwardBonusPoints && (
            <button
              type="button"
              onClick={() => {
                onAwardBonusPoints(
                  workbenchOwner.id,
                  25,
                  `Great 3D car build progress (${mountedCount}/8 pieces)`
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Requires Mom's 4-digit Parent PIN"
            >
              <Lock className="w-3.5 h-3.5" />
              <Crown className="w-3.5 h-3.5" />
              <span>Mom: Award +25 DP (PIN)</span>
            </button>
          )}
        </div>
      )}

      {/* Exact Classic Car Model Selector Strip with Real Car Photo Thumbnails */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 shrink-0 mr-1 flex items-center gap-1">
          <Car className="w-3.5 h-3.5 text-amber-400" />
          Exact Car:
        </span>
        {BUILDABLE_CARS.map((car) => {
          const isCurrent = car.id === targetCarId;
          return (
            <button
              key={car.id}
              type="button"
              onClick={() => handleSelectTargetCar(car.id)}
              className={`pl-1.5 pr-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border flex items-center gap-2 ${
                isCurrent
                  ? 'bg-amber-400/15 border-amber-400 text-amber-200 font-bold'
                  : 'bg-[#0B1B30] border-amber-500/15 text-slate-300 hover:text-white hover:border-amber-400/40'
              }`}
            >
              <img
                src={car.image}
                alt={car.name}
                referrerPolicy="no-referrer"
                className="w-8 h-5 rounded object-cover border border-white/15 shrink-0"
              />
              <span>
                {car.year} {car.name.replace(/^\d{4}\s+/, '').split(' ').slice(0, 2).join(' ')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Action Status Toast Banner */}
      {statusBanner && (
        <div className="px-4 py-2.5 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs font-semibold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            {statusBanner}
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-amber-300/70 hover:text-amber-200 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Side-by-Side (Desktop) / Clean Natural Scroll (Mobile & Tablet): 3D Showroom + Piece Bench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT (Desktop Sticky) / TOP (Mobile Natural Scroll) */}
        <div
          ref={stageContainerRef}
          className="lg:col-span-7 lg:sticky lg:top-20 space-y-2.5 scroll-mt-4"
        >
          <ClassicCar3DStage
            carId={currentCar.id}
            carName={currentCar.name}
            carYear={currentCar.year}
            carImage={currentCar.image}
            equippedParts={equippedParts}
            activeSlot={selectedSlot}
            previewPart={previewPart}
            paintFinish={paintFinish}
            showStripes={showStripes}
            revTrigger={revTrigger}
            isRevving={isRevving}
            redlineRpm={carSoundProfile.redlineRpm}
            engineLabel={carSoundProfile.engineType}
            onSelectSlot={(slot) => {
              setSelectedSlot(slot);
              setPreviewPart(null);
            }}
            onRevEngine={handleRevEngine}
            onHonkHorn={handleHonkHorn}
          />

          {/* Quick Car Paint & Color Options Bar */}
          {(() => {
            const activePaintId = equippedParts.paint;
            const customHex = parseCustomPaintHex(activePaintId);
            const activePaintEntry = PAINT_PALETTE_LIST.find((p) => p.id === activePaintId);
            const activeColorName = customHex
              ? `Custom Color (${customHex.toUpperCase()})`
              : activePaintEntry
              ? activePaintEntry.name
              : 'Bare Alloy Steel (Tap a color to paint!)';

            const handlePickColor = (colorId: string, label: string) => {
              setEquippedParts((prev) => ({ ...prev, paint: colorId }));
              setPreviewPart(null);
              sound.playApprovalFanfare();
              const hasBodyPanels = Boolean(
                equippedParts.grille || equippedParts.engine || equippedParts.aero || equippedParts.exhaust
              );
              showBanner(
                hasBodyPanels
                  ? `Painted ${currentCar.name} in ${label}!`
                  : `Selected ${label} — bolt on the Hood, Nose, Doors, or Tail to see it shine!`
              );
            };

            return (
              <div className="px-3.5 py-3 rounded-xl bg-[#0B1B30] border border-amber-500/25 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Palette className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-bold text-white whitespace-nowrap">Car Color:</span>
                    <span className="text-xs font-mono text-amber-300 truncate">{activeColorName}</span>
                  </div>

                  {/* Finish & Stripes Toggles */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="flex items-center p-0.5 rounded-lg bg-[#061020] border border-amber-500/20">
                      {(['gloss', 'pearl', 'matte'] as PaintFinishMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setPaintFinish(mode);
                            if (!equippedParts.paint) {
                              setEquippedParts((prev) => ({ ...prev, paint: 'paint_factory_showroom' }));
                            }
                          }}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                            paintFinish === mode
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowStripes((prev) => !prev);
                        if (!equippedParts.paint) {
                          setEquippedParts((prev) => ({ ...prev, paint: 'paint_factory_showroom' }));
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        showStripes
                          ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                          : 'bg-[#061020] border-amber-500/20 text-slate-400 hover:text-white'
                      }`}
                    >
                      Stripes: {showStripes ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>

                {/* 16 Instant Paint Swatches + Custom Any-Color Wheel */}
                <div className="flex items-center flex-wrap gap-2">
                  {PAINT_PALETTE_LIST.map((palette) => {
                    const isSelected = activePaintId === palette.id;
                    const display = getPaintDisplayColors(palette.id, currentCar.id);
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        onClick={() => handlePickColor(palette.id, palette.name)}
                        onMouseEnter={() => {
                          if (!isSelected) {
                            setPreviewPart({
                              slot: 'paint',
                              partId: palette.id,
                              isLocked: false,
                              label: palette.name,
                            });
                          }
                        }}
                        onMouseLeave={() => {
                          setPreviewPart((curr) =>
                            curr && curr.slot === 'paint' && curr.partId === palette.id ? null : curr
                          );
                        }}
                        title={palette.name}
                        aria-label={`Paint car ${palette.name}`}
                        className={`relative w-8 h-8 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                            : 'border-white/25 hover:scale-110 hover:border-amber-300/80'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${display.light} 0%, ${display.body} 70%)`,
                        }}
                      >
                        {showStripes && (
                          <span
                            className="w-1.5 h-full opacity-75 pointer-events-none"
                            style={{ backgroundColor: display.stripe }}
                          />
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] absolute" />
                        )}
                      </button>
                    );
                  })}

                  {/* Custom Any-Color Picker */}
                  <label
                    title="Pick any custom color"
                    className={`relative w-8 h-8 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center shrink-0 overflow-hidden ${
                      customHex
                        ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                        : 'border-white/35 hover:scale-110 hover:border-amber-300'
                    }`}
                    style={{
                      background:
                        customHex ||
                        'conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)',
                    }}
                  >
                    <input
                      type="color"
                      value={customHex || '#2563eb'}
                      onChange={(e) => {
                        const picked = e.target.value.toLowerCase();
                        setEquippedParts((prev) => ({ ...prev, paint: `paint_custom_${picked}` }));
                        setPreviewPart(null);
                      }}
                      className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                      aria-label="Pick a custom car color"
                    />
                    <span className="text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] pointer-events-none">
                      +
                    </span>
                  </label>
                </div>
              </div>
            );
          })()}

          {/* Compact Live Progress & Target Blueprint Reference Strip */}
          <div className="px-3.5 py-2.5 rounded-xl bg-[#0B1B30] border border-amber-500/25 flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[160px] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-300 font-semibold">
                  Assembly Progress: <strong className="text-amber-300">{mountedCount}/{WORKSHOP_SLOTS.length}</strong> pieces
                </span>
                <span className="text-amber-300 font-bold tabular-nums">{buildPercent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#061020] overflow-hidden border border-amber-500/20">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-500"
                  style={{ width: `${buildPercent}%` }}
                />
              </div>
            </div>

            {mountedCount < WORKSHOP_SLOTS.length && (
              <button
                type="button"
                onClick={() => {
                  const nextUnmounted =
                    WORKSHOP_SLOTS.find((s) => !equippedParts[s.slot] && s.slot !== selectedSlot) ||
                    WORKSHOP_SLOTS.find((s) => !equippedParts[s.slot]);
                  if (nextUnmounted) {
                    setSelectedSlot(nextUnmounted.slot);
                    setPreviewPart(null);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <span>Next Piece</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* RIGHT (Desktop) / BELOW (Mobile): 8-Piece Visual Selector + Real Piece Bench */}
        <div className="lg:col-span-5 bg-[#0B1B30] rounded-xl border border-amber-500/25 p-4 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white font-serif flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                Exact Car Parts Bench
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hover or tap Preview to hold any real piece above the car, then bolt it into place!
              </p>
            </div>
            <button
              type="button"
              onClick={() => stageContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="lg:hidden px-2.5 py-1.5 rounded-lg bg-[#081525] hover:bg-[#122947] border border-amber-500/30 text-[11px] font-bold text-amber-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
              <span>3D Car</span>
            </button>
          </div>

          {/* 8 Real-Piece Visual Selector Grid (4x2) */}
          <div className="grid grid-cols-4 gap-2">
            {WORKSHOP_SLOTS.map((slotCfg) => {
              const isSelected = selectedSlot === slotCfg.slot;
              const mountedId = equippedParts[slotCfg.slot];
              const isMounted = Boolean(mountedId);
              return (
                <button
                  key={slotCfg.slot}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(slotCfg.slot);
                    setPreviewPart(null);
                  }}
                  className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-amber-400/20 border-amber-400 text-white shadow-md'
                      : isMounted
                      ? 'bg-[#08172B] border-emerald-500/40 text-slate-200 hover:border-amber-400/50'
                      : 'bg-[#071322] border-amber-500/15 text-slate-300 hover:border-amber-400/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="w-9 h-7 rounded bg-[#050e1c] border border-white/10 flex items-center justify-center overflow-hidden p-0.5 shrink-0">
                      <CarPartVisual
                        slot={slotCfg.slot}
                        partId={mountedId || slotCfg.defaultOptionId}
                        carId={currentCar.id}
                        paintId={equippedParts.paint}
                        className="w-full h-full"
                      />
                    </div>
                    {isMounted ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="text-[10px] font-mono text-amber-300/80 shrink-0">+</span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold leading-tight truncate">{slotCfg.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Active Slot Parts Bench with Real Piece Visual Previews */}
          <div className="pt-3 border-t border-amber-500/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-amber-300">
                  {activeSlotConfig.label}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {equippedInActiveSlot
                    ? `Mounted: ${(() => {
                        const found = findPartOptionById(equippedInActiveSlot);
                        return found ? getCarSpecificPartName(found) : equippedInActiveSlot;
                      })()}`
                    : 'Choose the exact factory stock piece (free) or an upgrade below'}
                </p>
              </div>

              {equippedInActiveSlot && (
                <button
                  type="button"
                  onClick={() => handleRemoveSlotPiece(activeSlotConfig.slot)}
                  className="px-2.5 py-1 rounded-md bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/35 text-[11px] font-semibold text-rose-200 flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {activeSlotConfig.options.map((opt) => {
                const isEquipped = equippedInActiveSlot === opt.id;
                const isUnlocked = opt.isDefault || unlockedPartIds.includes(opt.id);
                const canAfford = workbenchOwner.points >= opt.cost;
                const displayName = getCarSpecificPartName(opt);
                const isPreviewing = previewPart?.slot === opt.slot && previewPart?.partId === opt.id;

                return (
                  <div
                    key={opt.id}
                    onMouseEnter={() => {
                      if (!isEquipped) {
                        setPreviewPart({
                          slot: opt.slot,
                          partId: opt.id,
                          isLocked: !isUnlocked,
                          label: displayName,
                        });
                      }
                    }}
                    onMouseLeave={() => {
                      setPreviewPart((curr) =>
                        curr && curr.slot === opt.slot && curr.partId === opt.id ? null : curr
                      );
                    }}
                    className={`p-3 rounded-xl border flex flex-col gap-2.5 transition-colors ${
                      isEquipped
                        ? 'bg-[#102744] border-amber-400'
                        : isPreviewing
                        ? 'bg-[#0D213B] border-amber-400/75'
                        : 'bg-[#071324] border-amber-500/20 hover:border-amber-400/45'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Authentic Real Piece Visual Blueprint Thumbnail */}
                      <div className="w-20 h-14 rounded-lg bg-[#050e1c] border border-amber-500/25 flex items-center justify-center p-1.5 shrink-0">
                        <CarPartVisual
                          slot={opt.slot}
                          partId={opt.id}
                          carId={currentCar.id}
                          paintId={opt.slot === 'paint' ? opt.id : equippedParts.paint}
                          className="w-full h-full"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
                            {displayName}
                          </h4>
                          <span
                            className={`text-[11px] font-mono font-bold shrink-0 tabular-nums ${
                              isEquipped
                                ? 'text-emerald-300'
                                : isUnlocked
                                ? 'text-amber-300'
                                : 'text-amber-200'
                            }`}
                          >
                            {isEquipped ? 'Mounted' : isUnlocked ? 'Free' : `${opt.cost} DP`}
                          </span>
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed">{opt.description}</p>

                        {(opt.hpBonus > 0 || opt.handlingBonus > 0) && (
                          <div className="flex items-center gap-3 text-[11px] font-mono">
                            {opt.hpBonus > 0 && (
                              <span className="text-amber-300">+{opt.hpBonus} HP</span>
                            )}
                            {opt.handlingBonus > 0 && (
                              <span className="text-cyan-300">+{opt.handlingBonus} Handling</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isEquipped && (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewPart(
                              isPreviewing
                                ? null
                                : {
                                    slot: opt.slot,
                                    partId: opt.id,
                                    isLocked: !isUnlocked,
                                    label: displayName,
                                  }
                            );
                            if (!isPreviewing) scrollTo3DCarOnMobile();
                          }}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                            isPreviewing
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                              : 'bg-[#0B1B30] hover:bg-[#122947] border-amber-500/25 text-slate-300 hover:text-white'
                          }`}
                          title="Hold this exact 3D piece above the car to inspect how it fits"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isPreviewing ? 'Previewing' : 'Preview'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleInstallOrUnlock(opt)}
                        disabled={isEquipped || (!isUnlocked && !canAfford)}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isEquipped
                            ? 'bg-emerald-600/25 text-emerald-200 border border-emerald-500/40 cursor-default'
                            : isUnlocked
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Bolted Onto Car</span>
                          </>
                        ) : isUnlocked ? (
                          <>
                            <Wrench className="w-3.5 h-3.5" />
                            <span>Bolt Piece Onto Car</span>
                          </>
                        ) : canAfford ? (
                          <>
                            <Flame className="w-3.5 h-3.5" />
                            <span>Unlock &amp; Bolt On ({opt.cost} DP)</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Need {opt.cost - workbenchOwner.points} More DP</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Earn More Points Helper CTA */}
          <div className="pt-3 border-t border-amber-500/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Earn Dragon Points by completing chores.</span>
            <button
              type="button"
              onClick={onSwitchToChores}
              className="text-amber-300 hover:text-amber-200 font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>Chores Checklist</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
