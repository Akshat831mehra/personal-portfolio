import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Matrix4, Quaternion, Vector3 } from "three";
import { showcaseTools } from "../data/content";
import { useRenderActive } from "../hooks/useRenderActive";
import { supportsWebGL } from "../lib/webgl";
import { Logo } from "./Logo";
import { CloseIcon } from "./ui/Icons";

const LAYOUTS = ["HELIX", "BARREL", "RING", "SPHERE"] as const;
type Layout = (typeof LAYOUTS)[number];

type Pose = {
  position: Vector3;
  quaternion: Quaternion;
  visible: boolean;
  depth: number; // 1 front, 0 back
  cardScale: number;
};

type Controls = {
  dragging: boolean;
  lastX: number;
  lastY: number;
  moved: number;
  velX: number;
  velY: number;
  touchAxis: "horizontal" | "vertical" | null;
};

const FEATURED_NAMES = [
  "AWS",
  "Kubernetes",
  "Docker",
  "Terraform",
  "Linux",
  "Azure DevOps",
  "Jenkins",
  "Ansible",
  "Git",
  "Python",
  "Prometheus",
  "Grafana",
] as const;

const FEATURED_TOOLS = FEATURED_NAMES.map((name) => {
  const found = showcaseTools.find((tool) => tool.name === name);
  return found ?? { name, logo: name.toLowerCase(), category: "Tool" };
});

const CARD_W = 140;
const CARD_H = 210;
const PERSPECTIVE = 2000;
const STAGE_MARGIN = 24;
const TRANSITION_MS = 700;
const CLICK_DISTANCE = 6;
const FRICTION = 0.92;
const TAU = Math.PI * 2;

const WINE_SHADES = ["#2a1519", "#4a1d26", "#3a1a20", "#5a232d"] as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}
function wrapAngle(value: number) {
  const wrapped = ((((value + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return wrapped === -Math.PI ? Math.PI : wrapped;
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

const TMP_POS = new Vector3();
const TMP_SCALE = new Vector3(1, 1, 1);
const TMP_MAT = new Matrix4();
const TMP_QUAT = new Quaternion();
const Y_AXIS = new Vector3(0, 1, 0);
const X_AXIS = new Vector3(1, 0, 0);
const Z_AXIS = new Vector3(0, 0, 1);

function quatFacingOutward(normal: Vector3): Quaternion {
  const n = normal.clone().normalize();
  const dot = n.z;
  const q = new Quaternion();
  if (dot > 0.9999) {
    q.identity();
  } else if (dot < -0.9999) {
    q.setFromAxisAngle(Y_AXIS, Math.PI);
  } else {
    const axis = new Vector3(0, 0, 1).cross(n).normalize();
    const angle = Math.acos(clamp(dot, -1, 1));
    q.setFromAxisAngle(axis, angle);
  }
  return q;
}

function quatFacingViewer(tiltZ: number): Quaternion {
  return new Quaternion().setFromAxisAngle(Z_AXIS, tiltZ);
}

// Icosahedron vertices (12), normalized.
function icosahedronVertices(): Vector3[] {
  const phi = (1 + Math.sqrt(5)) / 2;
  const verts = [
    new Vector3(-1, phi, 0),
    new Vector3(1, phi, 0),
    new Vector3(-1, -phi, 0),
    new Vector3(1, -phi, 0),
    new Vector3(0, -1, phi),
    new Vector3(0, 1, phi),
    new Vector3(0, -1, -phi),
    new Vector3(0, 1, -phi),
    new Vector3(phi, 0, -1),
    new Vector3(phi, 0, 1),
    new Vector3(-phi, 0, -1),
    new Vector3(-phi, 0, 1),
  ];
  return verts.map((v) => v.normalize());
}

function layoutConfig(layout: Layout) {
  switch (layout) {
    case "BARREL":
      return { radius: 280, cameraTiltX: -8 * (Math.PI / 180), cardScale: 1, visibleCount: 12 };
    case "HELIX":
      return { radius: 280, cameraTiltX: 0, cardScale: 1, visibleCount: 12 };
    case "RING":
      return { radius: 470, cameraTiltX: 0, cardScale: 1.15, visibleCount: 5 };
    case "SPHERE":
      return { radius: 250, cameraTiltX: 0, cardScale: 1, visibleCount: 12 };
  }
}

function makePose(position: Vector3, quaternion: Quaternion, visible: boolean, depth: number, cardScale: number): Pose {
  return { position, quaternion, visible, depth: clamp(depth, 0, 1), cardScale };
}

// Base (unfitted) layout pose.
function computeLayoutBase(
  layout: Layout,
  count: number,
  index: number,
  phase: number,
  orientation: Quaternion,
  stageW = 1200,
  stageH = 620,
): Pose {
  const cfg = layoutConfig(layout);

  if (layout === "RING") {
    // Responsive radius: about 470px on desktop, scaled down on small stages.
    const radius = Math.max(260, Math.min(cfg.radius, stageW * 0.42, stageH * 0.82));
    const step = (30 * Math.PI) / 180; // 30 degrees
    const angle = index * step + phase; // 0 = top
    // Wheel center is below stage center so top card (angle=0) sits at stage center.
    const centerY = radius;
    const x = Math.sin(angle) * radius;
    const y = -Math.cos(angle) * radius + centerY; // top card at y=0
    const z = 0;
    const a = wrapAngle(angle);
    // Only 5 visible: -2,-1,0,1,2 steps
    const visible = Math.abs(a) <= step * 2 + 0.01;
    const depth = visible ? 1 - Math.abs(a) / (step * 2.2) : 0;
    const tilt = a; // follow the circle
    const q = quatFacingViewer(tilt);
    return makePose(new Vector3(x, y, z), q, visible, depth, cfg.cardScale);
  }

  if (layout === "BARREL") {
    // ONE row, 30deg apart
    const radius = Math.max(180, Math.min(cfg.radius, stageW * 0.28));
    const step = (30 * Math.PI) / 180;
    const angle = index * step + phase;
    const x = Math.sin(angle) * radius;
    const y = 0;
    const z = Math.cos(angle) * radius;
    // face outward
    const normal = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const q = quatFacingOutward(normal);
    // apply camera tilt rotateX(-8deg) to the whole scene via pose transform (baked here for simplicity)
    const tilt = new Quaternion().setFromAxisAngle(X_AXIS, cfg.cameraTiltX);
    const pos = new Vector3(x, y, z).applyQuaternion(tilt);
    // also rotate the card normal/quat by tilt
    const qWorld = tilt.clone().multiply(q);
    const worldNormal = normal.clone().applyQuaternion(tilt).normalize();
    const depth = (worldNormal.z + 1) / 2;
    return makePose(pos, qWorld, true, depth, cfg.cardScale);
  }

  if (layout === "HELIX") {
    const radius = Math.max(170, Math.min(cfg.radius, stageW * 0.28));
    const cardsPerTurn = 10;
    const angleStep = TAU / cardsPerTurn;
    const risePerCard = 28;
    const total = count;
    const mid = (total - 1) / 2;
    const angle = index * angleStep + phase;
    const y = (index - mid) * risePerCard; // centered vertically
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    const normal = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const q = quatFacingOutward(normal);
    const depth = (z / radius + 1) / 2;
    return makePose(new Vector3(x, y, z), q, true, depth, cfg.cardScale);
  }

  // SPHERE: icosahedron vertices
  const radius = Math.max(150, Math.min(cfg.radius, stageW * 0.24, stageH * 0.34));
  // Use a stable reordered list where first is front-facing.
  const ordered = reorderedIcosahedron();
  const p = ordered[index % ordered.length].clone();
  // math y-up to CSS y-down
  const local = new Vector3(p.x, -p.y, p.z);
  local.applyQuaternion(orientation);
  const pos = local.multiplyScalar(radius);
  const normal = pos.clone().normalize();
  const q = quatFacingOutward(normal);
  const depth = (normal.z + 1) / 2;
  // card scale: reduce if needed to avoid intersection (computed later via fit, but keep 1 here)
  return makePose(pos, q, true, depth, cfg.cardScale);
}

function reorderedIcosahedron(): Vector3[] {
  // Put a vertex that maps to front (0,0,1) first, then spread nicely.
  const verts = icosahedronVertices();
  // Find vertex with max z
  let frontIdx = 0;
  for (let i = 1; i < verts.length; i++) if (verts[i].z > verts[frontIdx].z) frontIdx = i;
  const ordered: Vector3[] = [];
  const used = new Set<number>();
  // greedy nearest-by-angle ordering for stability
  let current = frontIdx;
  for (let k = 0; k < verts.length; k++) {
    ordered.push(verts[current]);
    used.add(current);
    // pick next closest not used (by angular distance)
    let best = -1;
    let bestDot = -2;
    for (let i = 0; i < verts.length; i++) {
      if (used.has(i)) continue;
      const dot = verts[current].dot(verts[i]);
      if (dot > bestDot) { bestDot = dot; best = i; }
    }
    if (best === -1) break;
    current = best;
  }
  return ordered;
}

// Project card corners to screen space (centered at 0,0) with perspective.
function projectCorners(
  pose: Pose,
  cardW: number,
  cardH: number,
  sceneScale: number,
  perspective: number,
): { x: number; y: number }[] {
  const hw = (cardW * pose.cardScale * sceneScale) / 2;
  const hh = (cardH * pose.cardScale * sceneScale) / 2;
  const pos = pose.position.clone().multiplyScalar(sceneScale);
  const corners = [
    new Vector3(-hw, -hh, 0),
    new Vector3(hw, -hh, 0),
    new Vector3(hw, hh, 0),
    new Vector3(-hw, hh, 0),
  ];
  return corners.map((c) => {
    c.applyQuaternion(pose.quaternion);
    c.add(pos);
    const z = c.z;
    const s = perspective / (perspective - z);
    return { x: c.x * s, y: c.y * s };
  });
}

function computeFitScale(
  layout: Layout,
  count: number,
  stageW: number,
  stageH: number,
  perspective: number,
  margin: number,
): number {
  if (stageW <= 0 || stageH <= 0) return 1;
  if (layout === "RING") return 1; // RING intentionally clips bottom

  const availW = Math.max(100, stageW - margin * 2);
  const availH = Math.max(100, stageH - margin * 2);

  let maxX = 0;
  let maxY = 0;
  const sampleAngles = 72;

  for (let s = 0; s < sampleAngles; s++) {
    const phase = (s / sampleAngles) * TAU;
    // For sphere, also sample some orientations.
    const orientations: Quaternion[] = [];
    if (layout === "SPHERE") {
      for (let t = 0; t < 12; t++) {
        const yaw = (t / 12) * TAU;
        const pitch = Math.sin(yaw * 2) * 0.35;
        const q = new Quaternion().setFromAxisAngle(Y_AXIS, yaw).multiply(new Quaternion().setFromAxisAngle(X_AXIS, pitch));
        orientations.push(q);
      }
    } else {
      orientations.push(new Quaternion()); // identity
    }

    for (const orientation of orientations) {
      for (let i = 0; i < count; i++) {
        const pose = computeLayoutBase(layout, count, i, layout === "SPHERE" ? 0 : phase, orientation, stageW, stageH);
        if (!pose.visible) continue;
        const pts = projectCorners(pose, CARD_W, CARD_H, 1, perspective);
        for (const p of pts) {
          maxX = Math.max(maxX, Math.abs(p.x));
          maxY = Math.max(maxY, Math.abs(p.y));
        }
      }
    }
  }

  if (maxX <= 0 || maxY <= 0) return 1;
  const scaleX = (availW / 2) / maxX;
  const scaleY = (availH / 2) / maxY;
  // Small safety factor for perspective growth on front cards.
  return Math.min(1, scaleX * 0.98, scaleY * 0.98);
}




export default function SkillsGallery() {
  const reduce = useReducedMotion();
  const { ref: inViewRef, active } = useRenderActive<HTMLDivElement>();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [layout, setLayout] = useState<Layout>("RING");
  const [fx, setFx] = useState(() => (typeof window === "undefined" ? true : window.innerWidth >= 640));
  const [selected, setSelected] = useState<number | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const controls = useRef<Controls>({ dragging: false, lastX: 0, lastY: 0, moved: 0, velX: 0, velY: 0, touchAxis: null });

  const phaseRef = useRef(0);
  const orientationRef = useRef(new Quaternion());
  const autoTimeRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);
  const rafRef = useRef(0);
  const ringSnapRafRef = useRef(0);

  const cancelRingSnap = () => {
    if (ringSnapRafRef.current) {
      cancelAnimationFrame(ringSnapRafRef.current);
      ringSnapRafRef.current = 0;
    }
  };

  const layoutRef = useRef<Layout>(layout);
  const fxRef = useRef(fx);
  const reduceRef = useRef(reduce === true);
  const selectedRef = useRef<number | null>(null);
  const activeRef = useRef(active);

  const tools = FEATURED_TOOLS;
  const count = tools.length;
  const selectedTool = selected !== null ? tools[selected] : null;
  const fallback = reduce === true || webgl === false;
  const loading = webgl === null;

  // Fit scales per layout (updated on resize)
  const fitScalesRef = useRef<Record<Layout, number>>({ HELIX: 1, BARREL: 1, RING: 1, SPHERE: 1 });
  const sphereCardScaleRef = useRef(1);
  const currentFitRef = useRef(1);
  const currentSphereCardScaleRef = useRef(1);

  // Transition state
  const transitionRef = useRef<{
    from: Layout;
    to: Layout;
    start: number;
    duration: number;
    fromPos: Vector3[];
    fromQuat: Quaternion[];
    fromDepth: number[];
    fromVisible: boolean[];
    fromCardScale: number[];
    fromFit: number;
    fromSphereCardScale: number;
  } | null>(null);

  // Current rendered pose cache
  const currentPos = useRef<Vector3[]>(tools.map(() => new Vector3()));
  const currentQuat = useRef<Quaternion[]>(tools.map(() => new Quaternion()));
  const currentDepth = useRef<number[]>(tools.map(() => 1));
  const currentVisible = useRef<boolean[]>(tools.map(() => true));
  const currentCardScale = useRef<number[]>(tools.map(() => 1));

  const sizeRef = useRef({ width: 0, height: 0 });

  useEffect(() => { setWebgl(supportsWebGL()); }, []);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { fxRef.current = fx; }, [fx]);
  useEffect(() => { reduceRef.current = reduce === true; }, [reduce]);
  useEffect(() => { activeRef.current = active; }, [active]);

  const setStageRefs = (node: HTMLDivElement | null) => {
    stageRef.current = node;
    (inViewRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
  };

  const recomputeFit = () => {
    const stage = stageRef.current;
    const width = stage?.clientWidth ?? 0;
    const height = stage?.clientHeight ?? 0;
    sizeRef.current = { width, height };
    const next: Record<Layout, number> = { HELIX: 1, BARREL: 1, RING: 1, SPHERE: 1 };
    (LAYOUTS as readonly Layout[]).forEach((l) => {
      next[l] = computeFitScale(l, count, width, height, PERSPECTIVE, STAGE_MARGIN);
    });
    fitScalesRef.current = next;
    // sphere card scale to avoid intersection (based on fitted radius)
    const sphereFit = next.SPHERE;
    const baseCardScale = 1;
    // check intersection
    const radius = layoutConfig("SPHERE").radius * sphereFit;
    const minAngle = 1.1071487177940904; // arccos(1/sqrt(5)) ~63.435deg
    const chord = 2 * radius * Math.sin(minAngle / 2);
    const maxW = CARD_W * sphereFit * baseCardScale;
    const maxH = CARD_H * sphereFit * baseCardScale;
    // use width/height box overlap proxy: ensure distance between centers > projected card size in local plane
    // stricter: diagonal*0.5 < chord*0.5
    const needed = chord * 0.92;
    const box = Math.max(maxW, maxH);
    sphereCardScaleRef.current = box > needed ? clamp(needed / box, 0.55, 1) : 1;
  };

  useEffect(() => {
    if (fallback) return;
    const stage = stageRef.current;
    if (!stage) return;
    recomputeFit();
    const ro = new ResizeObserver(() => recomputeFit());
    ro.observe(stage);
    window.addEventListener("resize", recomputeFit, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", recomputeFit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallback]);

  const changeLayout = (next: Layout) => {
    if (next === layoutRef.current) return;
    cancelRingSnap();
    const fromPos = currentPos.current.map((v) => v.clone());
    const fromQuat = currentQuat.current.map((q) => q.clone());
    const fromDepth = currentDepth.current.slice();
    const fromVisible = currentVisible.current.slice();
    const fromCardScale = currentCardScale.current.slice();
    transitionRef.current = {
      from: layoutRef.current,
      to: next,
      start: performance.now(),
      duration: reduceRef.current ? 0 : TRANSITION_MS,
      fromPos,
      fromQuat,
      fromDepth,
      fromVisible,
      fromCardScale,
      fromFit: currentFitRef.current,
      fromSphereCardScale: currentSphereCardScaleRef.current,
    };
    layoutRef.current = next;
    setLayout(next);
    setSelected(null);
    selectedRef.current = null;
    controls.current.velX = 0;
    controls.current.velY = 0;
  };

  // Main animation loop
  useEffect(() => {
    if (fallback) return;
    const tick = (ts: number) => {
      rafRef.current = requestAnimationFrame(tick);
      if (!activeRef.current) { lastTsRef.current = ts; return; }
      const last = lastTsRef.current ?? ts;
      const dt = Math.min((ts - last) / 1000, 0.05);
      lastTsRef.current = ts;
      const size = sizeRef.current;
      if (!size.width || !size.height) return;

      const control = controls.current;
      const currentLayout = layoutRef.current;
      const reduceMotion = reduceRef.current;

      // Inertia / auto-rotation
      if (!control.dragging) {
        if (currentLayout === "SPHERE") {
          if (Math.abs(control.velX) > 0.0001 || Math.abs(control.velY) > 0.0001) {
            const qYaw = new Quaternion().setFromAxisAngle(Y_AXIS, control.velX);
            const qPitch = new Quaternion().setFromAxisAngle(X_AXIS, control.velY);
            orientationRef.current.premultiply(qYaw).premultiply(qPitch).normalize();
            const decay = Math.pow(FRICTION, dt * 60);
            control.velX *= decay;
            control.velY *= decay;
          } else if (!reduceMotion) {
            autoTimeRef.current += dt;
            const qYaw = new Quaternion().setFromAxisAngle(Y_AXIS, dt * 0.18);
            const qPitch = new Quaternion().setFromAxisAngle(X_AXIS, Math.sin(autoTimeRef.current * 0.25) * 0.002);
            orientationRef.current.premultiply(qYaw).premultiply(qPitch).normalize();
          }
        } else {
          if (Math.abs(control.velX) > 0.0001) {
            phaseRef.current += control.velX;
            control.velX *= Math.pow(FRICTION, dt * 60);
          } else if (!reduceMotion) {
            const speed = currentLayout === "RING" ? 0.22 : 0.16;
            phaseRef.current += speed * dt;
          }
          control.velY *= Math.pow(FRICTION, dt * 60);
        }
      }
      // while dragging, pointer move applies directly and stores vel for inertia

      const transition = transitionRef.current;
      let tBlend = 1;
      if (transition) {
        const elapsed = ts - transition.start;
        tBlend = transition.duration <= 0 ? 1 : easeOutCubic(elapsed / transition.duration);
        if (tBlend >= 1) transitionRef.current = null;
      }

      const targetFit = fitScalesRef.current[currentLayout] ?? 1;
      const targetSphereCardScale = sphereCardScaleRef.current;
      const fit = transition && tBlend < 1 ? lerp(transition.fromFit, targetFit, tBlend) : targetFit;
      const sphereCardScale = transition && tBlend < 1 ? lerp(transition.fromSphereCardScale, targetSphereCardScale, tBlend) : targetSphereCardScale;
      currentFitRef.current = fit;
      currentSphereCardScaleRef.current = sphereCardScale;

      // Scale stage to fit: apply to positions and card size via matrix scale
      for (let i = 0; i < count; i++) {
        const base = computeLayoutBase(currentLayout, count, i, phaseRef.current, orientationRef.current, size.width, size.height);
        // Apply fit + sphere intersection scale
        const extraCardScale = currentLayout === "SPHERE" ? sphereCardScale : 1;
        const targetPos = base.position.clone().multiplyScalar(fit);
        const targetQuat = base.quaternion.clone();
        const targetDepth = base.depth;
        const targetVisible = base.visible;
        const targetCardScale = base.cardScale * fit * extraCardScale;

        let px: number, py: number, pz: number, qw: number, qx: number, qy: number, qz: number, depth: number, cardScale: number, visible: boolean;
        if (transition && tBlend < 1) {
          const fp = transition.fromPos[i];
          const fq = transition.fromQuat[i];
          px = lerp(fp.x, targetPos.x, tBlend);
          py = lerp(fp.y, targetPos.y, tBlend);
          pz = lerp(fp.z, targetPos.z, tBlend);
          TMP_QUAT.copy(fq).slerp(targetQuat, tBlend);
          qw = TMP_QUAT.w; qx = TMP_QUAT.x; qy = TMP_QUAT.y; qz = TMP_QUAT.z;
          depth = lerp(transition.fromDepth[i], targetDepth, tBlend);
          cardScale = lerp(transition.fromCardScale[i], targetCardScale, tBlend);
          // visibility: prefer showing during transition except ring edges
          if (currentLayout === "RING" || transition.from === "RING") {
            visible = targetVisible || (transition.fromVisible[i] && tBlend < 0.35);
            if (currentLayout === "RING" && !targetVisible && tBlend > 0.5) visible = false;
          } else {
            visible = true;
          }
        } else {
          px = targetPos.x; py = targetPos.y; pz = targetPos.z;
          qw = targetQuat.w; qx = targetQuat.x; qy = targetQuat.y; qz = targetQuat.z;
          depth = targetDepth; cardScale = targetCardScale; visible = targetVisible;
        }

        currentPos.current[i].set(px, py, pz);
        currentQuat.current[i].set(qx, qy, qz, qw);
        currentDepth.current[i] = depth;
        currentVisible.current[i] = visible;
        currentCardScale.current[i] = cardScale;

        const el = cardRefs.current[i];
        if (!el) continue;

        // Compose matrix: translate to center of card position, rotate, scale.
        // Card element is CARD_W x CARD_H with top-left at origin of local space; center it.
        TMP_POS.set(px - (CARD_W * cardScale) / 2, py - (CARD_H * cardScale) / 2, pz);
        TMP_SCALE.set(cardScale, cardScale, cardScale);
        TMP_QUAT.set(qx, qy, qz, qw);
        TMP_MAT.compose(TMP_POS, TMP_QUAT, TMP_SCALE);
        const m = TMP_MAT.elements;
        const matrixStr = `matrix3d(${m[0].toFixed(6)},${m[1].toFixed(6)},${m[2].toFixed(6)},${m[3].toFixed(6)},${m[4].toFixed(6)},${m[5].toFixed(6)},${m[6].toFixed(6)},${m[7].toFixed(6)},${m[8].toFixed(6)},${m[9].toFixed(6)},${m[10].toFixed(6)},${m[11].toFixed(6)},${m[12].toFixed(2)},${m[13].toFixed(2)},${m[14].toFixed(2)},${m[15].toFixed(6)})`;

        // Depth opacity: front 1 -> back 0.3
        let opacity: number;
        if (currentLayout === "RING") {
          opacity = visible ? (0.3 + 0.7 * clamp(depth, 0, 1)) : 0;
        } else {
          opacity = 0.3 + 0.7 * clamp(depth, 0, 1);
        }
        if (!visible) opacity = 0;

        const brightness = fxRef.current ? 0.78 + 0.22 * clamp(depth, 0, 1) : 1;
        const filter = fxRef.current && brightness < 0.995 ? `brightness(${brightness.toFixed(3)})` : "none";

        el.style.transform = matrixStr;
        el.style.opacity = opacity.toFixed(3);
        el.style.filter = filter;
        el.style.visibility = opacity > 0.01 ? "visible" : "hidden";
        el.style.pointerEvents = opacity > 0.35 && visible ? "auto" : "none";
        el.style.zIndex = String(Math.round(depth * 1000));
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (ringSnapRafRef.current) cancelAnimationFrame(ringSnapRafRef.current);
    };
  }, [fallback, count]);


  // Pointer / drag
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    cancelRingSnap();
    control.dragging = true;
    control.moved = 0;
    control.lastX = event.clientX;
    control.lastY = event.clientY;
    control.velX = 0;
    control.velY = 0;
    control.touchAxis = null;
    if (event.pointerType !== "touch") {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    if (!control.dragging) return;
    const dx = event.clientX - control.lastX;
    const dy = event.clientY - control.lastY;
    control.moved += Math.hypot(dx, dy);
    if (Math.hypot(dx, dy) > 2 && selectedRef.current !== null) {
      setSelected(null);
      selectedRef.current = null;
    }
    const isTouch = event.pointerType === "touch";
    if (isTouch) {
      if (control.touchAxis === null) {
        if (Math.abs(dx) + Math.abs(dy) < 4) return;
        control.touchAxis = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
      }
      if (layoutRef.current !== "SPHERE" && control.touchAxis === "vertical") {
        control.dragging = false;
        return;
      }
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }

    const sensitivity = 0.005;
    if (layoutRef.current === "SPHERE") {
      const qYaw = new Quaternion().setFromAxisAngle(Y_AXIS, dx * sensitivity);
      const qPitch = new Quaternion().setFromAxisAngle(X_AXIS, dy * sensitivity);
      orientationRef.current.premultiply(qYaw).premultiply(qPitch).normalize();
      control.velX = dx * sensitivity;
      control.velY = dy * sensitivity;
    } else {
      phaseRef.current += dx * sensitivity;
      control.velX = dx * sensitivity;
      control.velY = 0;
    }
    control.lastX = event.clientX;
    control.lastY = event.clientY;
  };

  const endDrag = (event?: ReactPointerEvent<HTMLDivElement>) => {
    controls.current.dragging = false;
    controls.current.touchAxis = null;
    if (event?.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Wheel for non-sphere layouts: only rotate on horizontal wheel or Shift+wheel.
  // Vertical wheel is left to the browser for normal page scrolling.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || fallback) return;
    const onWheel = (event: WheelEvent) => {
      if (layoutRef.current === "SPHERE") return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
      if (!horizontal) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      cancelRingSnap();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1;
      phaseRef.current += delta * unit * 0.002;
      controls.current.velX = 0;
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [fallback]);

  const rotateOneStep = (direction: 1 | -1) => {
    const l = layoutRef.current;
    if (l === "SPHERE") {
      const q = new Quaternion().setFromAxisAngle(Y_AXIS, (Math.PI / 6) * direction);
      orientationRef.current.premultiply(q).normalize();
    } else if (l === "RING") {
      phaseRef.current += (Math.PI / 6) * direction;
    } else if (l === "BARREL") {
      phaseRef.current += (Math.PI / 6) * direction; // 30deg
    } else {
      // helix: 1 card step
      phaseRef.current += (TAU / 10) * direction;
    }
    controls.current.velX = 0;
    controls.current.velY = 0;
  };

  const handleCardClick = (index: number) => {
    if (controls.current.moved >= CLICK_DISTANCE) return;
    const next = selectedRef.current === index ? null : index;
    setSelected(next);
    selectedRef.current = next;
    if (next !== null && layoutRef.current === "RING") {
      cancelRingSnap();
      const step = (30 * Math.PI) / 180;
      const target = -next * step;
      const current = phaseRef.current;
      const delta = wrapAngle(target - current);
      const start = current;
      const end = current + delta;
      const startTs = performance.now();
      const dur = reduceRef.current ? 0 : 450;
      const animateTo = (ts: number) => {
        const t = dur <= 0 ? 1 : clamp((ts - startTs) / dur, 0, 1);
        phaseRef.current = start + (end - start) * easeOutCubic(t);
        if (t < 1) {
          ringSnapRafRef.current = requestAnimationFrame(animateTo);
        } else {
          ringSnapRafRef.current = 0;
        }
      };
      ringSnapRafRef.current = requestAnimationFrame(animateTo);
    }
  };

  const onKeyDownCard = (event: ReactKeyboardEvent<HTMLDivElement>, index: number) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); rotateOneStep(-1); }
    else if (event.key === "ArrowRight") { event.preventDefault(); rotateOneStep(1); }
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      controls.current.moved = 0;
      handleCardClick(index);
    }
  };

  return (
    <div className="w-full">
      <p className="mono-label mb-3 text-[9px] text-muted/70">FIG. 02 — {count} FEATURED TOOLS</p>

      <div
        ref={setStageRefs}
        id="skills-stage"
        className="relative h-[460px] w-full cursor-grab select-none overflow-hidden active:cursor-grabbing sm:h-[560px] lg:h-[620px]"
        style={{ touchAction: "pan-y", perspective: `${PERSPECTIVE}px`, perspectiveOrigin: "50% 50%", isolation: "isolate" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(114,47,55,0.2),transparent_62%)]"
        />

        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="sphere-skeleton h-[64%] w-[64%] rounded-full opacity-60" />
          </div>
        ) : fallback ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <img src="/skills-fallback.svg" alt="" aria-hidden="true" className="h-full w-full object-contain p-2" draggable={false} />
          </div>
        ) : (
          <div
            className="absolute left-1/2 top-1/2 h-0 w-0"
            style={{ transformStyle: "preserve-3d" }}
          >
            {tools.map((tool, index) => (
              <div
                key={tool.name}
                ref={(el) => { cardRefs.current[index] = el; }}
                role="button"
                tabIndex={0}
                data-active={selected === index}
                className="skill-card absolute flex items-center justify-center border border-line"
                style={{
                  width: CARD_W,
                  height: CARD_H,
                  left: 0,
                  top: 0,
                  transformOrigin: "center center",
                  transformStyle: "preserve-3d",
                  background: WINE_SHADES[index % WINE_SHADES.length],
                  ["--logo-accent" as string]: index % 2 === 0 ? "#e8a3ad" : "#f3edee",
                  willChange: "transform, opacity",
                  visibility: "hidden",
                }}
                aria-label={`${tool.name}, ${tool.category}`}
                aria-pressed={selected === index}
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={(e) => { e.stopPropagation(); handleCardClick(index); }}
                onKeyDown={(e) => onKeyDownCard(e, index)}
              >
                {/* Front face */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4"
                  style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
                >
                  <Logo name={tool.logo} className="h-[56px] w-[56px] shrink-0" />
                  <span className="max-w-full break-words px-1 text-center font-mono text-[13px] uppercase leading-[1.35] tracking-[0.08em] text-paper">
                    {tool.name}
                  </span>
                </div>
                {/* Back face - plain, never mirrored text */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 border border-line/60"
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                    background: WINE_SHADES[(index + 1) % WINE_SHADES.length],
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mode switcher UI preserved. */}
      <div className="mt-4 grid grid-cols-1 items-center gap-4 border-t border-line pt-4 sm:grid-cols-[1fr_auto_1fr]">
        <span className="mono-label text-[9px] text-muted/70">LIVE 3D GALLERY</span>
        <div className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-line bg-surface/30 p-1" role="group" aria-label="Gallery layout">
          {LAYOUTS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => changeLayout(item)}
              aria-pressed={layout === item}
              disabled={fallback}
              className={`rounded-full px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors duration-300 ${
                layout === item ? "bg-paper text-ink" : "text-muted hover:text-paper"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setFx((value) => !value)}
            aria-pressed={fx}
            disabled={fallback}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-label transition-colors ${
              fx ? "border-wine-bright/50 bg-wine/15 text-rose" : "border-line text-muted hover:border-wine-bright/40 hover:text-paper"
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            FX<span className="text-[9px] opacity-80">{fx ? "ON" : "OFF"}</span>
          </button>
          <button
            type="button"
            onClick={() => setInfoOpen((value) => !value)}
            aria-expanded={infoOpen}
            aria-controls="gallery-info"
            aria-label="Gallery information"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-wine-bright hover:text-paper"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" /><path d="M12 10v6" /><path d="M12 7h.01" />
            </svg>
          </button>
        </div>
      </div>

      {infoOpen ? <p id="gallery-info" className="mt-3 text-[11px] leading-relaxed text-muted">Drag to spin (horizontal). On sphere, drag vertically too. Wheel rotates ring/helix/barrel. Click a card to select it. Arrow keys rotate one step.</p> : null}

      <div className="mt-4 flex min-h-[32px] items-center justify-between gap-4 border-t border-line pt-3">
        {selectedTool ? (
          <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-paper">
            {selectedTool.name}<span className="mx-2 text-wine-bright/60">·</span><span className="text-muted">{selectedTool.category}</span>
          </p>
        ) : <p className="font-mono text-[10px] text-muted/60">Select a card to see its tool and group</p>}
        {selectedTool ? <button type="button" onClick={() => { setSelected(null); selectedRef.current = null; }} aria-label="Clear selected tool" className="shrink-0 text-muted transition-colors hover:text-paper"><CloseIcon className="h-3.5 w-3.5" /></button> : null}
      </div>
    </div>
  );
}
