import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCw, Pause, Flame, Eye, Volume2, VolumeX } from 'lucide-react';
import type { CarSlotType } from './ClassicCarWorkshop';
import {
  getCarBodySpec,
  buildChassisGroup,
  buildGrilleNoseGroup,
  buildHoodEngineGroup,
  buildCabinAeroGroup,
  buildTailExhaustGroup,
  buildWheelsGroup,
  buildInteriorGroup,
  buildSteeringDashGroup,
  buildGhostZone,
  applyPreviewHoloStyle,
  type PaintFinishMode,
} from '../utils/car3dGeometry';

export interface PreviewPartState {
  slot: CarSlotType;
  partId: string;
  isLocked: boolean;
  label: string;
}

export interface ClassicCar3DStageProps {
  carId: string;
  carName: string;
  carYear: number;
  carImage?: string;
  equippedParts: Record<CarSlotType, string | null>;
  activeSlot: CarSlotType;
  previewPart?: PreviewPartState | null;
  paintFinish?: PaintFinishMode;
  showStripes?: boolean;
  revTrigger: number;
  isRevving: boolean;
  redlineRpm?: number;
  engineLabel?: string;
  onSelectSlot: (slot: CarSlotType) => void;
  onRevEngine: () => void;
  onHonkHorn?: () => void;
}

type CameraPresetId = 'hero' | 'front' | 'hood' | 'side' | 'tail' | 'cockpit';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { label: '3/4 View', pos: [4.25, 2.05, 4.15], target: [0, 0.56, 0] },
  front: { label: 'Nose', pos: [4.85, 1.15, 0.5], target: [0.6, 0.54, 0] },
  hood: { label: 'Hood', pos: [2.7, 2.45, 2.25], target: [0.95, 0.64, 0] },
  side: { label: 'Side', pos: [0.05, 1.22, 5.25], target: [0, 0.56, 0] },
  tail: { label: 'Tail', pos: [-4.65, 1.32, 1.48], target: [-0.65, 0.54, 0] },
  cockpit: { label: 'Cockpit', pos: [-0.82, 2.15, 1.75], target: [0.1, 0.72, 0] },
};

const SLOT_CAMERA_PRESET: Record<CarSlotType, CameraPresetId> = {
  engine: 'hood',
  exhaust: 'tail',
  grille: 'front',
  wheels: 'side',
  interior: 'cockpit',
  steering: 'cockpit',
  aero: 'hero',
  paint: 'hero',
};

const SLOT_LABELS: Record<CarSlotType, string> = {
  grille: 'Front Nose & Grille',
  engine: 'Hood & Engine',
  aero: 'Doors, Roof & Aero',
  exhaust: 'Tail & Exhaust',
  wheels: 'Wheels & Tires',
  interior: 'Interior Seats',
  steering: 'Steering & Dash',
  paint: 'Paint & Concours Gloss',
};

const ASSEMBLY_OFFSETS: Record<CarSlotType, THREE.Vector3> = {
  grille: new THREE.Vector3(0.95, 0.12, 0),
  engine: new THREE.Vector3(0, 1.05, 0),
  aero: new THREE.Vector3(0, 1.15, 0),
  exhaust: new THREE.Vector3(-0.95, 0.12, 0),
  wheels: new THREE.Vector3(0, -0.35, 0),
  interior: new THREE.Vector3(0, 0.9, 0),
  steering: new THREE.Vector3(0, 0.8, 0),
  paint: new THREE.Vector3(0, 0, 0),
};

const PREVIEW_HOVER_OFFSETS: Record<CarSlotType, THREE.Vector3> = {
  grille: new THREE.Vector3(0.38, 0.08, 0),
  engine: new THREE.Vector3(0, 0.44, 0),
  aero: new THREE.Vector3(0, 0.42, 0),
  exhaust: new THREE.Vector3(-0.38, 0.08, 0),
  wheels: new THREE.Vector3(0, 0.02, 0),
  interior: new THREE.Vector3(0, 0.36, 0),
  steering: new THREE.Vector3(0, 0.32, 0),
  paint: new THREE.Vector3(0, 0, 0),
};

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const ClassicCar3DStage: React.FC<ClassicCar3DStageProps> = ({
  carId,
  carName,
  carYear,
  carImage,
  equippedParts,
  activeSlot,
  previewPart = null,
  paintFinish = 'gloss',
  showStripes = true,
  revTrigger,
  isRevving,
  redlineRpm = 6500,
  engineLabel,
  onSelectSlot,
  onRevEngine,
  onHonkHorn,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [autoTwirl, setAutoTwirl] = useState<boolean>(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [hoveredSlot, setHoveredSlot] = useState<CarSlotType | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [liveRpm, setLiveRpm] = useState<number>(850);

  const autoTwirlRef = useRef<boolean>(autoTwirl);
  autoTwirlRef.current = autoTwirl;

  const onSelectSlotRef = useRef(onSelectSlot);
  onSelectSlotRef.current = onSelectSlot;

  const carIdRef = useRef(carId);
  const equippedRef = useRef(equippedParts);
  const activeSlotRef = useRef(activeSlot);
  const prevActiveSlotRef = useRef(activeSlot);
  const previewPartRef = useRef<PreviewPartState | null>(previewPart);
  const paintFinishRef = useRef<PaintFinishMode>(paintFinish);
  const showStripesRef = useRef<boolean>(showStripes);
  activeSlotRef.current = activeSlot;
  previewPartRef.current = previewPart;
  paintFinishRef.current = paintFinish;
  showStripesRef.current = showStripes;

  const revPulseRef = useRef<number>(0);
  const isRevvingRef = useRef<boolean>(isRevving);
  isRevvingRef.current = isRevving;
  const prevRevTriggerRef = useRef<number>(revTrigger);

  const sceneApiRef = useRef<{
    rebuildCar: (
      targetCarId: string,
      parts: Record<CarSlotType, string | null>,
      selected: CarSlotType,
      preview: PreviewPartState | null,
      finish: PaintFinishMode,
      stripes: boolean,
      prevParts?: Record<CarSlotType, string | null>,
      carChanged?: boolean
    ) => void;
    flyToPreset: (preset: CameraPresetId) => void;
  } | null>(null);

  // Trigger dramatic 3D engine rev pulse + live RPM tachometer sweep
  useEffect(() => {
    if (revTrigger !== prevRevTriggerRef.current) {
      prevRevTriggerRef.current = revTrigger;
      revPulseRef.current = 1.0;
    }
  }, [revTrigger]);

  // Animate numeric RPM gauge while revving
  useEffect(() => {
    if (!isRevving) {
      setLiveRpm(850);
      return;
    }
    const start = performance.now();
    const timer = window.setInterval(() => {
      const elapsedSec = (performance.now() - start) / 1000;
      // Realistic throttle blip wave: surge up to redline, brief shift dip, surge again, settle
      const wave =
        elapsedSec < 0.55
          ? elapsedSec / 0.55
          : elapsedSec < 1.05
          ? 0.72 + Math.sin((elapsedSec - 0.55) * Math.PI * 2) * 0.25
          : Math.max(0.12, 1 - (elapsedSec - 1.05) * 0.42);
      const jitter = (Math.random() - 0.5) * 180;
      const rpm = Math.round(850 + (redlineRpm - 850) * Math.min(1, Math.max(0, wave)) + jitter);
      setLiveRpm(Math.max(850, Math.min(redlineRpm + 200, rpm)));
    }, 65);
    return () => window.clearInterval(timer);
  }, [isRevving, redlineRpm, revTrigger]);

  // Rebuild 3D car assemblies whenever car model, equipped parts, active slot, or hover preview changes
  useEffect(() => {
    const prev = equippedRef.current;
    const carChanged = carIdRef.current !== carId;
    carIdRef.current = carId;
    equippedRef.current = equippedParts;

    sceneApiRef.current?.rebuildCar(
      carId,
      equippedParts,
      activeSlot,
      previewPart,
      paintFinish,
      showStripes,
      carChanged ? undefined : prev,
      carChanged
    );

    if (prevActiveSlotRef.current !== activeSlot) {
      prevActiveSlotRef.current = activeSlot;
      const targetPreset = SLOT_CAMERA_PRESET[activeSlot] || 'hero';
      setActivePreset(targetPreset);
      sceneApiRef.current?.flyToPreset(targetPreset);
    }
  }, [carId, equippedParts, activeSlot, previewPart, paintFinish, showStripes]);

  // Initialize Three.js WebGL stage once on mount
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;

    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (probeGl) {
        const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
        isSoftwareGl = /swiftshader|llvmpipe|softpipe|software|basic render|mesa/i.test(rendererStr);
        probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      }

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.error('[ClassicCar3DStage] WebGL init error:', err);
      setWebglError('3D WebGL view is temporarily unavailable on this browser. Your pieces are still saving safely.');
      return;
    }

    setWebglError(null);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 340);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('3D showroom paused by your browser GPU. Tap Reload to restore 3D view.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    mount.innerHTML = '';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    mount.appendChild(renderer.domElement);

    // 2. Scene & Studio Reflection Environment (RoomEnvironment + PMREMGenerator)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x061020);
    scene.fog = new THREE.FogExp2(0x061020, 0.03);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // 3. Camera & OrbitControls (Full 360° Twirl)
    const camera = new THREE.PerspectiveCamera(
      38,
      (mount.clientWidth || 640) / (mount.clientHeight || 420),
      0.1,
      60
    );
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 3.0;
    controls.maxDistance = 8.6;
    controls.minPolarAngle = 0.16;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.autoRotate = !isSoftwareGl && autoTwirlRef.current;
    controls.autoRotateSpeed = 1.25;
    controls.update();

    // 4. Studio Showroom 3-Point Lighting (Warm Key + Cool Sky Fill + Gold Rim)
    const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x0b1628, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.35);
    keyLight.position.set(5.5, 7.6, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 1.2);
    rimLight.position.set(-5.8, 3.8, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.68);
    fillLight.position.set(-4.0, 2.5, 4.5);
    scene.add(fillLight);

    // 5. Showroom Turntable Platform (grounded at y = 0)
    const turntableGroup = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.45, 3.6, 0.18, 64),
      new THREE.MeshStandardMaterial({ color: 0x0a182c, metalness: 0.45, roughness: 0.34 })
    );
    deck.position.y = -0.09;
    deck.receiveShadow = true;
    turntableGroup.add(deck);

    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.45, 0.036, 12, 72),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.92, roughness: 0.18 })
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.005;
    turntableGroup.add(goldRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.74, 0.012, 8, 64),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.8, roughness: 0.3 })
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.004;
    turntableGroup.add(innerRing);

    const outerFloor = new THREE.Mesh(
      new THREE.CircleGeometry(16, 48),
      new THREE.MeshStandardMaterial({ color: 0x050d1a, roughness: 0.85, metalness: 0.15 })
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.y = -0.18;
    turntableGroup.add(outerFloor);

    const shadowTex = createSoftShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.3, 2.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.006;
    turntableGroup.add(contactShadow);
    scene.add(turntableGroup);

    // 6. Car Root, Part Slot Containers & Live Floating Piece Preview Container
    const carRoot = new THREE.Group();
    scene.add(carRoot);

    const slotContainers: Partial<Record<CarSlotType, THREE.Group>> = {};
    let previewWrapper: THREE.Group | null = null;
    let previewBaseOffset = new THREE.Vector3(0, 0, 0);

    const slotAnimProgress: Record<CarSlotType, number> = {
      wheels: 1,
      engine: 1,
      grille: 1,
      exhaust: 1,
      interior: 1,
      steering: 1,
      aero: 1,
      paint: 1,
    };

    const buildPartBySlot = (
      slot: CarSlotType,
      partId: string,
      paintId: string | null,
      spec: ReturnType<typeof getCarBodySpec>,
      finish: PaintFinishMode,
      stripes: boolean
    ): THREE.Group | null => {
      switch (slot) {
        case 'grille':
          return buildGrilleNoseGroup(partId, paintId, spec, finish, stripes);
        case 'engine':
          return buildHoodEngineGroup(partId, paintId, spec, finish, stripes);
        case 'aero':
          return buildCabinAeroGroup(partId, paintId, spec, finish, stripes);
        case 'exhaust':
          return buildTailExhaustGroup(partId, paintId, spec, finish, stripes);
        case 'wheels':
          return buildWheelsGroup(partId, spec);
        case 'interior':
          return buildInteriorGroup(partId);
        case 'steering':
          return buildSteeringDashGroup(partId);
        default:
          return null;
      }
    };

    const rebuildCar = (
      targetCarId: string,
      parts: Record<CarSlotType, string | null>,
      selected: CarSlotType,
      preview: PreviewPartState | null,
      finish: PaintFinishMode,
      stripes: boolean,
      prevParts?: Record<CarSlotType, string | null>,
      carChanged?: boolean
    ) => {
      while (carRoot.children.length > 0) {
        const child = carRoot.children[0];
        carRoot.remove(child);
        disposeObject3D(child);
      }
      previewWrapper = null;

      const spec = getCarBodySpec(targetCarId);
      // If user is previewing a paint finish, show that paint live on the car!
      const effectivePaintId =
        preview && preview.slot === 'paint' ? preview.partId : parts.paint;
      const hasWheels = Boolean(parts.wheels || (preview && preview.slot === 'wheels'));

      // 1. Bare Chassis matched to the exact car's wheelbase & width
      carRoot.add(buildChassisGroup(spec, hasWheels));

      // 2. Mount all 7 physical body/mechanical slots
      const physicalSlots: CarSlotType[] = [
        'grille',
        'engine',
        'aero',
        'exhaust',
        'wheels',
        'interior',
        'steering',
      ];

      for (const slot of physicalSlots) {
        const partId = parts[slot];
        const isBeingPreviewed = Boolean(preview && preview.slot === slot && preview.partId !== partId);
        const wrapper = new THREE.Group();

        if (isBeingPreviewed && preview) {
          // Show the REAL 3D piece hovering slightly above its mounting spot!
          const piece = buildPartBySlot(slot, preview.partId, effectivePaintId, spec, finish, stripes);
          if (piece) {
            applyPreviewHoloStyle(piece, preview.isLocked);
            wrapper.add(piece);
            previewBaseOffset = PREVIEW_HOVER_OFFSETS[slot].clone();
            wrapper.position.copy(previewBaseOffset);
            previewWrapper = wrapper;
          }
          slotAnimProgress[slot] = 1;
        } else if (partId) {
          const piece = buildPartBySlot(slot, partId, effectivePaintId, spec, finish, stripes);
          if (piece) {
            wrapper.add(piece);
          }
          if (!carChanged && prevParts && prevParts[slot] !== partId) {
            slotAnimProgress[slot] = 0;
            const offset = ASSEMBLY_OFFSETS[slot];
            wrapper.position.set(offset.x, offset.y, offset.z);
          } else {
            slotAnimProgress[slot] = 1;
            wrapper.position.set(0, 0, 0);
          }
        } else {
          // Unmounted slot: show wireframe ghost OR if it's the active slot, still show ghost ready to tap
          wrapper.add(buildGhostZone(slot, selected === slot, spec));
          slotAnimProgress[slot] = 1;
        }

        slotContainers[slot] = wrapper;
        carRoot.add(wrapper);
      }
    };

    rebuildCar(
      carIdRef.current,
      equippedRef.current,
      activeSlotRef.current,
      previewPartRef.current,
      paintFinishRef.current,
      showStripesRef.current
    );

    // 7. Smooth camera preset transitions
    let camGoalPos: THREE.Vector3 | null = null;
    let camGoalTarget: THREE.Vector3 | null = null;

    const flyToPreset = (preset: CameraPresetId) => {
      const p = CAMERA_PRESETS[preset];
      camGoalPos = new THREE.Vector3(...p.pos);
      camGoalTarget = new THREE.Vector3(...p.target);
    };

    const onControlStart = () => {
      camGoalPos = null;
      camGoalTarget = null;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onControlEnd = () => {
      renderer.domElement.style.cursor = 'grab';
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // 8. Raycasting so kids can tap any 3D piece or ghost slot right on the car
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitSlot = (clientX: number, clientY: number): CarSlotType | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(carRoot.children, true);
      for (const hit of hits) {
        const s = hit.object.userData?.slot as CarSlotType | undefined;
        if (s) return s;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 6) {
        const hitSlot = getHitSlot(e.clientX, e.clientY);
        if (hitSlot) {
          onSelectSlotRef.current(hitSlot);
        }
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons !== 0) return;
      const hitSlot = getHitSlot(e.clientX, e.clientY);
      setHoveredSlot((prev) => (prev === hitSlot ? prev : hitSlot));
      renderer.domElement.style.cursor = hitSlot ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // 9. Resize handling
    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 640;
      const h = mount.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(mount);

    // 10. Frame loop with software WebGL fence pacing, smooth drop-in & real Rev Engine kinematics
    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            rafId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            rafId = window.setTimeout(cb, 60);
          }
        };
        rafId = window.setTimeout(poll, 6);
      } else {
        rafId = window.setTimeout(cb, 60);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      controls.autoRotate = !isSoftwareGl && autoTwirlRef.current && !camGoalPos;

      // Smooth camera glide
      if (camGoalPos && camGoalTarget) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalPos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalPos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalPos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalTarget.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalTarget.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalTarget.z, 6, dt);
        if (camera.position.distanceTo(camGoalPos) < 0.03) {
          camGoalPos = null;
          camGoalTarget = null;
        }
      }

      // Smooth damped piece drop-in assembly animation
      (Object.keys(slotAnimProgress) as CarSlotType[]).forEach((slot) => {
        const wrapper = slotContainers[slot];
        if (!wrapper || wrapper === previewWrapper) return;
        if (slotAnimProgress[slot] < 0.999) {
          slotAnimProgress[slot] = THREE.MathUtils.damp(slotAnimProgress[slot], 1, 7.5, dt);
          const t = 1 - slotAnimProgress[slot];
          const offset = ASSEMBLY_OFFSETS[slot];
          wrapper.position.set(offset.x * t, offset.y * t, offset.z * t);
        } else {
          wrapper.position.set(0, 0, 0);
        }
      });

      // Gentle breathing hover animation on the live 3D Preview Piece so you see where it drops in!
      if (previewWrapper) {
        const bob = Math.sin(elapsed * 3.8) * 0.045;
        previewWrapper.position.set(
          previewBaseOffset.x,
          previewBaseOffset.y + bob,
          previewBaseOffset.z
        );
      }

      // Sustained Rev Engine kinematics while audio is playing OR rev pulse is decaying
      if (isRevvingRef.current) {
        revPulseRef.current = THREE.MathUtils.damp(revPulseRef.current, 0.88, 5, dt);
      } else if (revPulseRef.current > 0.005) {
        revPulseRef.current = THREE.MathUtils.damp(revPulseRef.current, 0, 2.2, dt);
      } else {
        revPulseRef.current = 0;
      }

      const amp = revPulseRef.current;
      if (amp > 0.005) {
        // Real longitudinal V8/V12 engine torque roll + chassis rumble vibration
        carRoot.position.y = Math.sin(elapsed * 64) * 0.016 * amp;
        carRoot.rotation.x = Math.sin(elapsed * 14) * 0.022 * amp; // Torque twist!
        carRoot.rotation.z = Math.sin(elapsed * 42) * 0.011 * amp;

        // Spin wheels during throttle blip
        const wheelsGrp = slotContainers.wheels;
        if (wheelsGrp) {
          wheelsGrp.traverse((obj) => {
            if (obj.name === 'wheel_unit') {
              obj.rotation.z -= dt * 22 * amp;
            }
          });
        }

        // Flare glowing exhaust backfire flame cones!
        const exhaustGrp = slotContainers.exhaust;
        if (exhaustGrp) {
          exhaustGrp.traverse((obj) => {
            if (obj.name === 'exhaust_flame_rev' || obj.name === 'exhaust_flame_always') {
              obj.visible = true;
              const flicker = 0.75 + Math.abs(Math.sin(elapsed * 48)) * 0.65;
              obj.scale.set(0.85 + amp * 0.5, (0.7 + amp * 1.15) * flicker, 0.85 + amp * 0.5);
            }
          });
        }
      } else {
        carRoot.position.y = 0;
        carRoot.rotation.x = 0;
        carRoot.rotation.z = 0;

        const exhaustGrp = slotContainers.exhaust;
        if (exhaustGrp) {
          exhaustGrp.traverse((obj) => {
            if (obj.name === 'exhaust_flame_rev') {
              obj.visible = false;
            } else if (obj.name === 'exhaust_flame_always') {
              obj.visible = true;
              obj.scale.set(0.75, 0.75 + Math.sin(elapsed * 18) * 0.12, 0.75);
            }
          });
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    sceneApiRef.current = {
      rebuildCar,
      flyToPreset,
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      sceneApiRef.current = null;
      resizeObs.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      disposeObject3D(scene);
      envTarget.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, []);

  const mountedCount = Object.values(equippedParts).filter(Boolean).length;
  const isBareMetal = !equippedParts.paint;

  const handleSelectPreset = (preset: CameraPresetId) => {
    setActivePreset(preset);
    sceneApiRef.current?.flyToPreset(preset);
  };

  return (
    <div className="relative rounded-xl overflow-hidden border border-amber-500/30 bg-[#061020] shadow-2xl">
      {/* Top Minimal Car Identity & Target Blueprint Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#081529] border-b border-amber-500/20">
        <div className="flex items-center gap-2.5 min-w-0">
          {carImage && (
            <img
              src={carImage}
              alt={carName}
              referrerPolicy="no-referrer"
              className="w-10 h-7 rounded object-cover border border-amber-400/40 shrink-0"
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-white font-serif truncate">
                {carYear} {carName}
              </span>
              <span className="hidden sm:inline text-[11px] font-mono text-slate-400 shrink-0">
                · {mountedCount}/8 pieces{isBareMetal && mountedCount > 0 ? ' · Bare Alloy' : ''}
              </span>
            </div>
            {previewPart ? (
              <p className="text-[11px] font-mono text-amber-300 truncate">
                Previewing piece on car: {previewPart.label}
              </p>
            ) : hoveredSlot ? (
              <p className="text-[11px] font-mono text-amber-300 truncate">
                Tap to assemble: {SLOT_LABELS[hoveredSlot]}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 truncate">
                Drag to twirl 360° · Tap any piece on the car to build it
              </p>
            )}
          </div>
        </div>

        {/* Live RPM Readout while Revving */}
        {isRevving && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-amber-400/15 border border-amber-400/50 text-amber-200 text-xs font-mono font-bold tabular-nums shrink-0">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>{liveRpm.toLocaleString()} RPM</span>
            {engineLabel && <span className="hidden md:inline text-[10px] text-amber-300/80">· {engineLabel}</span>}
          </div>
        )}
      </div>

      {/* Dedicated Three.js 3D WebGL Canvas Mount */}
      {webglError ? (
        <div className="w-full h-[250px] sm:h-[310px] lg:h-[430px] flex flex-col items-center justify-center p-6 text-center bg-[#061020] space-y-3">
          <p className="text-sm font-bold text-amber-300">{webglError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Reload 3D Showroom
          </button>
        </div>
      ) : (
        <div
          ref={canvasMountRef}
          className="w-full h-[250px] sm:h-[310px] lg:h-[430px] select-none touch-none"
          aria-label="Interactive 3D Classic Motorcar Showroom — Drag to rotate 360 degrees"
        />
      )}

      {/* Bottom Showroom Turntable, Camera Angles & Working Rev Engine Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#081529] border-t border-amber-500/20">
        {/* Camera Angle Presets */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0 mr-1" />
          {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetId) => (
            <button
              key={presetId}
              type="button"
              onClick={() => handleSelectPreset(presetId)}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activePreset === presetId
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'bg-[#0D213B] text-slate-300 hover:text-white border border-amber-500/15'
              }`}
            >
              {CAMERA_PRESETS[presetId].label}
            </button>
          ))}
        </div>

        {/* Twirl 360°, Classic Horn & Working Rev Engine */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAutoTwirl((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              autoTwirl
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                : 'bg-[#0D213B] text-slate-300 hover:text-white border border-amber-500/20'
            }`}
          >
            {autoTwirl ? <Pause className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
            <span>{autoTwirl ? 'Twirling' : 'Twirl 360°'}</span>
          </button>

          {onHonkHorn && (
            <button
              type="button"
              onClick={onHonkHorn}
              className="px-2.5 py-1.5 rounded-md text-xs font-bold bg-[#0D213B] hover:bg-[#153156] text-amber-200 border border-amber-500/25 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              title="Sound the classic dual-trumpet horn"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Horn</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRevEngine}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              isRevving
                ? 'bg-orange-500 hover:bg-orange-400 text-white shadow-md'
                : equippedParts.engine
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                : 'bg-[#122947] hover:bg-[#193860] text-amber-200 border border-amber-400/40'
            }`}
            title={
              isRevving
                ? 'Stop engine rev'
                : equippedParts.engine
                ? `Rev the ${carYear} ${carName} engine!`
                : 'Mount the Hood & Engine to hear it roar!'
            }
          >
            {isRevving ? <VolumeX className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
            <span>{isRevving ? 'Stop Rev' : 'Rev Engine'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
