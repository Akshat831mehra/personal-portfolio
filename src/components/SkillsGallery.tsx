import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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
  /** Normalized depth for dimming: 1 = front, 0 = back/hidden edge. */
  depth: number;
  /** Scale multiplier for layout-specific sizing. */
  scale: number;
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

const CLICK_DISTANCE = 6;
const FRICTION = 0.92; // per 16ms frame-equivalent, applied with dt
const TRANSITION_MS = 700;
const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const RING_PALETTE = [
  "#2a1519",
  "#3a1a20",
  "#4a1d26",
  "#5a232d",
  "#722F37",
] as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

function wrapAngle(value: number) {
  const wrapped = ((value + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return wrapped === -Math.PI ? Math.PI : wrapped;
}

function metricsFor(viewportWidth: number) {
  if (viewportWidth >= 1024) return { cardWidth: 104, cardHeight: 138 };
  if (viewportWidth >= 640) return { cardWidth: 92, cardHeight: 122 };
  return { cardWidth: 78, cardHeight: 104 };
}

// Reusable objects to avoid per-frame allocations.
const TMP_POS = new Vector3();
const TMP_SCALE = new Vector3(1, 1, 1);
const TMP_MAT = new Matrix4();
const TMP_QUAT = new Quaternion();
const Y_AXIS = new Vector3(0, 1, 0);
const X_AXIS = new Vector3(1, 0, 0);
const Z_AXIS = new Vector3(0, 0, 1);

/**
 * Build a quaternion that faces outward from origin for a point on a sphere.
 * Card "front" is +Z in local space; we want local +Z to point along `normal`.
 * CSS Y is down, so we keep that convention consistently.
 */
function quatFacingOutward(normal: Vector3): Quaternion {
  const n = normal.clone().normalize();
  // Default forward is +Z.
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

/**
 * Quaternion that makes a card face the viewer (+Z) but tilted by `tiltZ` radians
 * around Z (for the RING look) and optionally a slight Y tilt.
 */
function quatFacingViewer(tiltZ: number): Quaternion {
  const q = new Quaternion();
  q.setFromAxisAngle(Z_AXIS, tiltZ);
  return q;
}

function fibonacciPoint(index: number, count: number): Vector3 {
  const y = 1 - ((index + 0.5) / count) * 2;
  const ring = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = index * GOLDEN_ANGLE;
  // y is up-positive in math here; caller maps to CSS Y-down.
  return new Vector3(Math.cos(theta) * ring, y, Math.sin(theta) * ring);
}

function makePose(
  position: Vector3,
  quaternion: Quaternion,
  visible: boolean,
  depth: number,
  scale = 1,
): Pose {
  return { position, quaternion, visible, depth: clamp(depth, 0, 1), scale };
}

function computeLayout(
  layout: Layout,
  count: number,
  index: number,
  phase: number,
  orientation: Quaternion,
  size: { width: number; height: number; cardWidth: number; cardHeight: number; viewportWidth: number },
): Pose {
  const { width, height, cardWidth, cardHeight, viewportWidth } = size;

  if (layout === "RING") {
    // Flat wheel facing viewer, centered below so upper arc is visible.
    const radius = Math.max(120, Math.min(width * 0.48, height * 1.05, 520));
    // Place wheel center below stage center so top arc sits in view.
    const centerY = radius * 0.55;
    const centerZ = 0;
    const step = clamp((cardWidth * 1.18) / radius, 0.28, 0.55);
    const angle = index * step + phase; // 0 is top of wheel
    const x = Math.sin(angle) * radius;
    const y = -Math.cos(angle) * radius + centerY; // top when angle=0
    const z = centerZ;
    // Visible only on upper arc (front-facing portion of wheel).
    const a = wrapAngle(angle);
    const visibleArc = (85 * Math.PI) / 180;
    const visible = Math.abs(a) <= visibleArc;
    const depth = visible ? 1 - Math.abs(a) / visibleArc : 0;
    // Tilt card along arc for Ferris-wheel feel.
    const tilt = clamp(a, -0.7, 0.7);
    const q = quatFacingViewer(tilt);
    return makePose(new Vector3(x, y, z), q, visible, depth, 1);
  }

  if (layout === "HELIX") {
    const cardsPerTurn = 12;
    const angleStep = TAU / cardsPerTurn;
    const turns = count / cardsPerTurn;
    const radius = Math.max(120, Math.min(width * 0.32, 320, height * 0.55));
    const totalHeight = Math.max(height * 0.75, turns * cardHeight * 0.9);
    const yStart = -totalHeight / 2;
    const yEnd = totalHeight / 2;
    const t = count <= 1 ? 0.5 : index / (count - 1);
    const y = yStart + t * (yEnd - yStart);
    const angle = index * angleStep + phase;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    // Face outward from helix axis.
    const normal = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const q = quatFacingOutward(normal);
    // Depth from z (cos angle): 1 front, -1 back.
    const depth = (z / radius + 1) / 2;
    return makePose(new Vector3(x, y, z), q, true, depth, 1);
  }

  if (layout === "BARREL") {
    const rows = 3;
    const perRow = Math.ceil(count / rows);
    const row = index % rows;
    const col = Math.floor(index / rows);
    const angleStep = TAU / perRow;
    const radius = Math.max(120, Math.min(width * 0.34, 340, height * 0.6));
    const rowSpacing = Math.min(cardHeight * 1.25, (height * 0.72) / Math.max(1, rows - 1));
    const y = (row - (rows - 1) / 2) * rowSpacing;
    // Offset alternate rows.
    const angle = col * angleStep + phase + (row % 2 === 0 ? 0 : angleStep / 2);
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    const normal = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const q = quatFacingOutward(normal);
    const depth = (z / radius + 1) / 2;
    return makePose(new Vector3(x, y, z), q, true, depth, 1);
  }

  // SPHERE
  const radius = Math.max(110, Math.min(width * 0.34, height * 0.38, viewportWidth < 640 ? 170 : 260));
  const p = fibonacciPoint(index, count);
  // p.y is math-up; convert to CSS Y-down by negating.
  const local = new Vector3(p.x, -p.y, p.z);
  // Apply orientation (drag/auto-rotate).
  local.applyQuaternion(orientation);
  const pos = local.clone().multiplyScalar(radius);
  // Face outward from sphere center after rotation.
  const normal = pos.clone().normalize();
  const q = quatFacingOutward(normal);
  const depth = (normal.z + 1) / 2;
  return makePose(pos, q, true, depth, 1);
}

export default function SkillsGallery() {
  const reduce = useReducedMotion();
  const { ref, active } = useRenderActive<HTMLDivElement>();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [layout, setLayout] = useState<Layout>("RING");
  const [fx, setFx] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth >= 640,
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const controls = useRef<Controls>({
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    velX: 0,
    velY: 0,
    touchAxis: null,
  });

  // Motion state
  const phaseRef = useRef(0); // for RING/HELIX/BARREL (radians)
  const orientationRef = useRef(new Quaternion()); // for SPHERE
  const autoTimeRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);
  const rafRef = useRef(0);

  // Layout transition state
  const transitionRef = useRef<{
    from: Layout;
    to: Layout;
    start: number;
    duration: number;
    // snapshot of poses at transition start
    fromPos: Vector3[];
    fromQuat: Quaternion[];
    fromDepth: number[];
    fromScale: number[];
    fromVisible: boolean[];
  } | null>(null);

  // Current rendered pose cache (for smooth mid-transition retargeting)
  const currentPos = useRef<Vector3[]>(showcaseTools.map(() => new Vector3()));
  const currentQuat = useRef<Quaternion[]>(showcaseTools.map(() => new Quaternion()));
  const currentDepth = useRef<number[]>(showcaseTools.map(() => 1));
  const currentScale = useRef<number[]>(showcaseTools.map(() => 1));
  const currentVisible = useRef<boolean[]>(showcaseTools.map(() => true));

  const sizeRef = useRef({ width: 0, height: 0, cardWidth: 104, cardHeight: 138, viewportWidth: 1440 });
  const layoutRef = useRef<Layout>(layout);
  const fxRef = useRef(fx);
  const reduceRef = useRef(reduce === true);
  const selectedRef = useRef<number | null>(null);
  const activeRef = useRef(active);

  const tools = showcaseTools;
  const selectedTool = selected !== null ? tools[selected] : null;
  const fallback = reduce === true || webgl === false;
  const loading = webgl === null;

  useEffect(() => setWebgl(supportsWebGL()), []);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { fxRef.current = fx; }, [fx]);
  useEffect(() => { reduceRef.current = reduce === true; }, [reduce]);
  useEffect(() => { activeRef.current = active; }, [active]);

  // Merge external ref from hook with local ref.
  const setStageRefs = (node: HTMLDivElement | null) => {
    stageRef.current = node;
    (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
  };

  // Measure stage
  useEffect(() => {
    if (fallback) return;
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const viewportWidth = typeof window === "undefined" ? 1440 : window.innerWidth;
      const m = metricsFor(viewportWidth);
      const firstCard = cardRefs.current.find(Boolean);
      sizeRef.current = {
        width: stage.clientWidth,
        height: stage.clientHeight,
        cardWidth: firstCard?.offsetWidth || m.cardWidth,
        cardHeight: firstCard?.offsetHeight || m.cardHeight,
        viewportWidth,
      };
    };
    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(stage);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [fallback, ref]);

  // Layout change: start transition from current poses.
  const changeLayout = (next: Layout) => {
    if (next === layoutRef.current) return;
    // Snapshot current poses
    const fromPos = currentPos.current.map((v) => v.clone());
    const fromQuat = currentQuat.current.map((q) => q.clone());
    const fromDepth = currentDepth.current.slice();
    const fromScale = currentScale.current.slice();
    const fromVisible = currentVisible.current.slice();
    transitionRef.current = {
      from: layoutRef.current,
      to: next,
      start: performance.now(),
      duration: reduceRef.current ? 0 : TRANSITION_MS,
      fromPos,
      fromQuat,
      fromDepth,
      fromScale,
      fromVisible,
    };
    layoutRef.current = next;
    setLayout(next);
    setSelected(null);
    selectedRef.current = null;
    // Reset velocities for a clean feel on layout switch
    controls.current.velX = 0;
    controls.current.velY = 0;
  };

  // Main animation loop
  useEffect(() => {
    if (fallback) return;

    const tick = (ts: number) => {
      rafRef.current = requestAnimationFrame(tick);
      if (!activeRef.current) {
        lastTsRef.current = ts;
        return;
      }
      const last = lastTsRef.current ?? ts;
      const dt = Math.min((ts - last) / 1000, 0.05); // seconds, clamped
      lastTsRef.current = ts;

      const size = sizeRef.current;
      if (!size.width || !size.height) return;

      const control = controls.current;
      const currentLayout = layoutRef.current;
      const reduceMotion = reduceRef.current;

      // Apply inertia / auto-rotation
      if (!control.dragging) {
        if (currentLayout === "SPHERE") {
          // Apply velocity to orientation (inertia)
          if (Math.abs(control.velX) > 0.0001 || Math.abs(control.velY) > 0.0001) {
            const qYaw = new Quaternion().setFromAxisAngle(Y_AXIS, control.velX);
            const qPitch = new Quaternion().setFromAxisAngle(X_AXIS, control.velY);
            orientationRef.current.premultiply(qYaw).premultiply(qPitch).normalize();
            const decay = Math.pow(FRICTION, dt * 60);
            control.velX *= decay;
            control.velY *= decay;
          } else if (!reduceMotion) {
            autoTimeRef.current += dt;
            const yaw = dt * 0.18;
            const pitch = Math.sin(autoTimeRef.current * 0.25) * 0.002;
            const qYaw = new Quaternion().setFromAxisAngle(Y_AXIS, yaw);
            const qPitch = new Quaternion().setFromAxisAngle(X_AXIS, pitch);
            orientationRef.current.premultiply(qYaw).premultiply(qPitch).normalize();
          }
        } else {
          // RING/HELIX/BARREL: phase rotation inertia
          if (Math.abs(control.velX) > 0.0001) {
            phaseRef.current += control.velX;
            const decay = Math.pow(FRICTION, dt * 60);
            control.velX *= decay;
          } else if (!reduceMotion) {
            const speed = currentLayout === "RING" ? 0.25 : 0.18;
            phaseRef.current += speed * dt;
          }
          control.velY *= Math.pow(FRICTION, dt * 60);
        }
      }
      // While dragging, pointer move applies deltas directly and stores velX/velY for inertia.

      const transition = transitionRef.current;
      let tBlend = 1;
      if (transition) {
        const elapsed = ts - transition.start;
        tBlend = transition.duration <= 0 ? 1 : easeOutCubic(elapsed / transition.duration);
        if (tBlend >= 1) transitionRef.current = null;
      }

      const n = tools.length;
      for (let i = 0; i < n; i++) {
        const target = computeLayout(currentLayout, n, i, phaseRef.current, orientationRef.current, size);
        let px: number, py: number, pz: number;
        let qw: number, qx: number, qy: number, qz: number;
        let depth: number;
        let scale: number;
        let visible: boolean;

        if (transition && tBlend < 1) {
          const fp = transition.fromPos[i];
          const fq = transition.fromQuat[i];
          // Lerp position
          px = fp.x + (target.position.x - fp.x) * tBlend;
          py = fp.y + (target.position.y - fp.y) * tBlend;
          pz = fp.z + (target.position.z - fp.z) * tBlend;
          // Slerp rotation
          TMP_QUAT.copy(fq).slerp(target.quaternion, tBlend);
          qw = TMP_QUAT.w; qx = TMP_QUAT.x; qy = TMP_QUAT.y; qz = TMP_QUAT.z;
          depth = transition.fromDepth[i] + (target.depth - transition.fromDepth[i]) * tBlend;
          scale = transition.fromScale[i] + (target.scale - transition.fromScale[i]) * tBlend;
          // During transition show cards unless both hidden
          visible = target.visible || transition.fromVisible[i] || tBlend < 0.5;
          // fade visibility at edges
          if (!target.visible && tBlend > 0.6) visible = false;
          if (!transition.fromVisible[i] && tBlend < 0.4) visible = target.visible && tBlend > 0.2;
        } else {
          px = target.position.x; py = target.position.y; pz = target.position.z;
          qw = target.quaternion.w; qx = target.quaternion.x; qy = target.quaternion.y; qz = target.quaternion.z;
          depth = target.depth; scale = target.scale; visible = target.visible;
        }

        // Store current
        currentPos.current[i].set(px, py, pz);
        currentQuat.current[i].set(qx, qy, qz, qw);
        currentDepth.current[i] = depth;
        currentScale.current[i] = scale;
        currentVisible.current[i] = visible;

        const el = cardRefs.current[i];
        if (!el) continue;

        // Build matrix: translate * rotate * scale
        // Center card on (px,py,pz): card element is cardW x cardH anchored at (0,0) in scene.
        TMP_POS.set(px - size.cardWidth / 2, py - size.cardHeight / 2, pz);
        TMP_SCALE.setScalar(scale);
        TMP_QUAT.set(qx, qy, qz, qw);
        TMP_MAT.compose(TMP_POS, TMP_QUAT, TMP_SCALE);
        const m = TMP_MAT.elements;
        // matrix3d expects column-major, which is what three.js provides.
        const matrixStr = `matrix3d(${m[0].toFixed(6)},${m[1].toFixed(6)},${m[2].toFixed(6)},${m[3].toFixed(6)},${m[4].toFixed(6)},${m[5].toFixed(6)},${m[6].toFixed(6)},${m[7].toFixed(6)},${m[8].toFixed(6)},${m[9].toFixed(6)},${m[10].toFixed(6)},${m[11].toFixed(6)},${m[12].toFixed(2)},${m[13].toFixed(2)},${m[14].toFixed(2)},${m[15].toFixed(6)})`;

        // Depth-based styling
        const isRing = currentLayout === "RING";
        let opacity: number;
        if (isRing) {
          opacity = visible ? 0.25 + 0.75 * depth : 0;
        } else {
          // Dim back-facing cards by depth.
          const d = clamp(depth, 0, 1);
          opacity = 0.18 + 0.82 * Math.pow(d, 1.2);
          if (d < 0.08) opacity = Math.min(opacity, 0.18);
        }

        // fx: subtle brightness by depth
        const brightness = fxRef.current ? 0.72 + 0.28 * clamp(depth, 0, 1) : 1;
        const filter = fxRef.current && brightness < 0.995 ? `brightness(${brightness.toFixed(3)})` : "none";

        el.style.transform = matrixStr;
        el.style.opacity = opacity.toFixed(3);
        el.style.filter = filter;
        el.style.visibility = opacity > 0.01 ? "visible" : "hidden";
        el.style.pointerEvents = opacity > 0.25 && visible ? "auto" : "none";
        // No manual zIndex: real 3D handles occlusion.
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [fallback, tools.length]);

  // Pointer / drag handling
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    control.dragging = true;
    control.moved = 0;
    control.lastX = event.clientX;
    control.lastY = event.clientY;
    control.velX = 0;
    control.velY = 0;
    control.touchAxis = null;
    // capture only for mouse/pen immediately; touch decides after axis lock
    if (event.pointerType !== "touch") {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    if (!control.dragging) return;
    const dx = event.clientX - control.lastX;
    const dy = event.clientY - control.lastY;
    const move = Math.hypot(dx, dy);
    control.moved += move;
    if (move > 2 && selectedRef.current !== null) {
      setSelected(null);
      selectedRef.current = null;
    }

    const isTouch = event.pointerType === "touch";
    if (isTouch) {
      if (control.touchAxis === null) {
        if (Math.abs(dx) + Math.abs(dy) < 4) return;
        control.touchAxis = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
      }
      // For non-sphere layouts, vertical touch scrolls the page.
      if (layoutRef.current !== "SPHERE" && control.touchAxis === "vertical") {
        control.dragging = false;
        return;
      }
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }

    const currentLayout = layoutRef.current;
    const sensitivity = 0.005;
    if (currentLayout === "SPHERE") {
      // Apply immediately for responsive drag; keep vel for inertia on release.
      const qYaw = new Quaternion().setFromAxisAngle(Y_AXIS, dx * sensitivity);
      const qPitch = new Quaternion().setFromAxisAngle(X_AXIS, dy * sensitivity);
      orientationRef.current.premultiply(qYaw).premultiply(qPitch).normalize();
      control.velX = dx * sensitivity;
      control.velY = dy * sensitivity;
    } else {
      // Horizontal drag rotates phase.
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

  // Wheel for RING (and also nice for others): rotate phase.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || fallback) return;
    const onWheel = (event: WheelEvent) => {
      if (layoutRef.current === "SPHERE") {
        // let page scroll; sphere is drag-oriented
        return;
      }
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1;
      phaseRef.current += (delta * unit) * 0.002;
      controls.current.velX = 0;
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [fallback]);

  const rotateOneStep = (direction: 1 | -1) => {
    const currentLayout = layoutRef.current;
    if (currentLayout === "SPHERE") {
      const step = (Math.PI / 8) * direction;
      const q = new Quaternion().setFromAxisAngle(Y_AXIS, step);
      orientationRef.current.premultiply(q).normalize();
    } else if (currentLayout === "RING") {
      const { cardWidth, width, height } = sizeRef.current;
      const radius = Math.max(120, Math.min(width * 0.48, height * 1.05, 520));
      const step = clamp((cardWidth * 1.18) / radius, 0.28, 0.55);
      phaseRef.current += direction * step;
    } else if (currentLayout === "HELIX") {
      const step = (TAU / 12) * 0.5;
      phaseRef.current += direction * step;
    } else {
      // BARREL
      const perRow = Math.ceil(tools.length / 3);
      const step = (TAU / perRow) * 0.5;
      phaseRef.current += direction * step;
    }
  };

  const handleCardClick = (index: number) => {
    if (controls.current.moved >= CLICK_DISTANCE) return;
    const next = selectedRef.current === index ? null : index;
    setSelected(next);
    selectedRef.current = next;
    // For RING, also rotate selected card toward top.
    if (next !== null && layoutRef.current === "RING") {
      const { cardWidth, width, height } = sizeRef.current;
      const radius = Math.max(120, Math.min(width * 0.48, height * 1.05, 520));
      const step = clamp((cardWidth * 1.18) / radius, 0.28, 0.55);
      // target phase so that index*step + phase == 0 (mod TAU) => phase = -index*step
      const target = -next * step;
      // shortest path from current phase
      const current = phaseRef.current;
      const delta = wrapAngle(target - current);
      // animate via velocity-like nudge by setting a transition of phase using a tween
      // simple: ease by setting phase directly over time using a small manual tween
      const start = current;
      const end = current + delta;
      const startTs = performance.now();
      const dur = reduceRef.current ? 0 : 450;
      const animateTo = (ts: number) => {
        const t = dur <= 0 ? 1 : clamp((ts - startTs) / dur, 0, 1);
        phaseRef.current = start + (end - start) * easeOutCubic(t);
        if (t < 1) requestAnimationFrame(animateTo);
      };
      requestAnimationFrame(animateTo);
    }
  };

  const onKeyDownCard = (event: React.KeyboardEvent, index: number) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      rotateOneStep(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      rotateOneStep(1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      controls.current.moved = 0;
      handleCardClick(index);
    }
  };

  return (
    <div className="w-full">
      <p className="mono-label mb-3 text-[9px] text-muted/70">FIG. 02 — {tools.length} TOOLS</p>

      <div
        ref={setStageRefs}
        id="skills-stage"
        className="relative h-[420px] w-full cursor-grab select-none overflow-hidden p-4 active:cursor-grabbing sm:h-[460px] lg:h-[520px]"
        style={{ touchAction: "pan-y", perspective: "1200px", perspectiveOrigin: "50% 50%", isolation: "isolate" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(114,47,55,0.2),transparent_60%)]"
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
            ref={sceneRef}
            className="absolute left-1/2 top-1/2 h-0 w-0"
            style={{ transformStyle: "preserve-3d" }}
          >
            {tools.map((tool, index) => (
              <button
                key={tool.name}
                ref={(el) => { cardRefs.current[index] = el; }}
                type="button"
                data-active={selected === index}
                className="skill-card absolute flex h-[104px] w-[78px] flex-col items-center justify-center gap-2 border border-line p-2 sm:h-[122px] sm:w-[92px] sm:gap-2.5 sm:p-3 lg:h-[138px] lg:w-[104px] lg:gap-3 lg:p-3.5"
                style={{
                  left: 0,
                  top: 0,
                  transformOrigin: "center center",
                  transformStyle: "preserve-3d",
                  background: RING_PALETTE[index % RING_PALETTE.length],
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
                <Logo name={tool.logo} className="h-7 w-7 shrink-0 sm:h-8 sm:w-8 lg:h-9 lg:w-9" />
                <span className="line-clamp-2 max-w-full break-words px-0.5 text-center font-mono text-[10px] uppercase leading-[1.4] tracking-[0.07em] text-paper lg:text-[11px]">
                  {tool.name}
                </span>
              </button>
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
