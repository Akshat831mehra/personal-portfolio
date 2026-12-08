import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { showcaseTools } from "../data/content";
import { useRenderActive } from "../hooks/useRenderActive";
import { supportsWebGL } from "../lib/webgl";
import { Logo } from "./Logo";
import { CloseIcon } from "./ui/Icons";

const LAYOUTS = ["HELIX", "BARREL", "RING", "SPHERE"] as const;
type Layout = (typeof LAYOUTS)[number];

const CLICK_DISTANCE = 6;
const FRICTION = 0.94;
const SMOOTHING_MS = 120;
const OMEGA = 0.1; // shared angular speed, rad/s
const RING_SPEED = 0.25; // RING card-steps/s
const RING_VISIBLE_ANGLE = (80 * Math.PI) / 180;
const RING_INNER_ANGLE = (45 * Math.PI) / 180;
const RING_SCALE_ANGLE = (70 * Math.PI) / 180;
const RING_TILT_LIMIT = (35 * Math.PI) / 180;
const SPHERE_YAW_SPEED = 0.12;
const TAU = Math.PI * 2;

const RING_PALETTE = [
  "#2a1519",
  "#3a1a20",
  "#4a1d26",
  "#5a232d",
  "#722F37",
] as const;

type CardState = {
  x: number;
  y: number;
  rot: number;
  scale: number;
  opacity: number;
  blur: number;
};

type CardTarget = CardState & {
  rendered: boolean;
  zIndex: number;
  pointerEvents: boolean;
  focus: number;
};

type RenderedStyle = {
  x: number;
  y: number;
  rot: number;
  scale: number;
  opacity: number;
  blur: number;
  filter: string;
  zIndex: number;
  visibility: string;
  pointerEvents: string;
  willChange: string;
};

type Size = {
  width: number;
  height: number;
  cardWidth: number;
  cardHeight: number;
  viewportWidth: number;
};

type Controls = {
  rotY: number;
  rotX: number;
  velY: number;
  velX: number;
  dragging: boolean;
  lastX: number;
  lastY: number;
  moved: number;
  touchAxis: "horizontal" | "vertical" | null;
};

type StyleWrite = {
  button: HTMLButtonElement;
  property: keyof CSSStyleDeclaration;
  value: string;
};

type Vector3 = { x: number; y: number; z: number };
type Quaternion = { w: number; x: number; y: number; z: number };

const IDENTITY_QUATERNION: Quaternion = { w: 1, x: 0, y: 0, z: 0 };
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function wrapPeriodic(value: number, period: number) {
  if (!Number.isFinite(value) || period <= 0) return 0;
  const wrapped = ((value + period / 2) % period + period) % period - period / 2;
  return wrapped === -period / 2 ? period / 2 : wrapped;
}

function metricsFor(viewportWidth: number) {
  if (viewportWidth >= 1024) return { cardWidth: 104, cardHeight: 138 };
  if (viewportWidth >= 640) return { cardWidth: 92, cardHeight: 122 };
  return { cardWidth: 78, cardHeight: 104 };
}

function hiddenTarget(x: number, y: number): CardTarget {
  return {
    x,
    y,
    rot: 0,
    scale: 0.88,
    opacity: 0,
    blur: 0,
    rendered: false,
    zIndex: 0,
    pointerEvents: false,
    focus: 0,
  };
}

function evenlySpaced(count: number, desired: number) {
  const total = Math.max(0, Math.min(count, Math.round(desired)));
  if (total >= count) return Array.from({ length: count }, (_, index) => index);
  if (!total) return [];
  const selected = new Set<number>();
  for (let index = 0; index < total; index += 1) {
    selected.add(Math.min(count - 1, Math.floor((index * count) / total)));
  }
  return [...selected].sort((a, b) => a - b);
}

function quatMultiply(a: Quaternion, b: Quaternion): Quaternion {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  };
}

function quatNormalize(value: Quaternion): Quaternion {
  const length = Math.hypot(value.w, value.x, value.y, value.z) || 1;
  return {
    w: value.w / length,
    x: value.x / length,
    y: value.y / length,
    z: value.z / length,
  };
}

function quatFromAxisAngle(axis: Vector3, angle: number): Quaternion {
  const length = Math.hypot(axis.x, axis.y, axis.z) || 1;
  const half = angle / 2;
  const sin = Math.sin(half);
  return quatNormalize({
    w: Math.cos(half),
    x: (axis.x / length) * sin,
    y: (axis.y / length) * sin,
    z: (axis.z / length) * sin,
  });
}

function quatRotate(rotation: Quaternion, vector: Vector3): Vector3 {
  const pure: Quaternion = { w: 0, ...vector };
  const inverse: Quaternion = {
    w: rotation.w,
    x: -rotation.x,
    y: -rotation.y,
    z: -rotation.z,
  };
  const rotated = quatMultiply(quatMultiply(rotation, pure), inverse);
  return { x: rotated.x, y: rotated.y, z: rotated.z };
}

function fibonacciPoints(count: number): Vector3[] {
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - ((index + 0.5) / count) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = index * GOLDEN_ANGLE;
    return {
      x: Math.cos(theta) * ring,
      y,
      z: Math.sin(theta) * ring,
    };
  });
}

const FIBONACCI_POINTS = fibonacciPoints(showcaseTools.length);

function applyFx(
  targets: CardTarget[],
  renderedIndices: number[],
  enabled: boolean,
  maxBlur: number,
) {
  if (!enabled) return;
  const candidates = renderedIndices
    .slice()
    .sort((a, b) => targets[b].focus - targets[a].focus)
    .slice(0, 12);
  const allowed = new Set(candidates);

  for (const index of renderedIndices) {
    if (!allowed.has(index)) {
      targets[index].blur = 0;
      continue;
    }
    const blur = clamp((1 - targets[index].focus) * maxBlur, 0, maxBlur);
    targets[index].blur = Math.round(blur * 2) / 2;
  }
}

function buildTargets({
  layout,
  width,
  height,
  cardWidth,
  cardHeight,
  viewportWidth,
  phase,
  orientation,
  reducedCards,
}: {
  layout: Layout;
  width: number;
  height: number;
  cardWidth: number;
  cardHeight: number;
  viewportWidth: number;
  phase: number;
  orientation: Quaternion;
  reducedCards: boolean;
}) {
  const count = showcaseTools.length;
  const cx = width / 2;
  const cy = height / 2;
  const targets = Array.from({ length: count }, () => hiddenTarget(cx, cy));
  const renderedIndices: number[] = [];

  if (!width || !height || !count) return { targets, renderedIndices };

  if (layout === "RING") {
    const radius = Math.max(1, Math.min(0.46 * width, 1.0 * height));
    const step = (cardWidth * 1.28) / radius;
    const yTop = 0.24 * height;
    const wheelCenterY = yTop + radius;
    const period = count * step;
    const rendered = (theta: number) => Math.abs(theta) <= RING_VISIBLE_ANGLE;

    for (let index = 0; index < count; index += 1) {
      const theta = wrapPeriodic(index * step + phase, period);
      const absoluteAngle = Math.abs(theta);
      if (!rendered(theta)) continue;

      const target = targets[index];
      const angleProgress = clamp(absoluteAngle / RING_VISIBLE_ANGLE, 0, 1);
      const fadeStart = RING_INNER_ANGLE; // 45°
      const fadeEnd = RING_VISIBLE_ANGLE; // 80°
      const inFull = absoluteAngle <= fadeStart;
      const opacity = inFull
        ? 1
        : absoluteAngle <= fadeEnd
          ? 1 - (absoluteAngle - fadeStart) / (fadeEnd - fadeStart)
          : 0;

      target.rendered = true;
      target.x = cx + radius * Math.sin(theta);
      target.y = wheelCenterY - radius * Math.cos(theta);
      target.rot = clamp(theta, -RING_TILT_LIMIT, RING_TILT_LIMIT); // output in degrees below
      // `rot` remains radians internally; rendering converts to degrees.
      target.scale = 1 - 0.15 * clamp(absoluteAngle / RING_SCALE_ANGLE, 0, 1);
      target.opacity = clamp(opacity, 0, 1);
      target.zIndex = Math.round(50 - absoluteAngle * (180 / Math.PI));
      target.pointerEvents = true;
      target.focus = 1 - angleProgress;
      renderedIndices.push(index);
    }
    return { targets, renderedIndices };
  }

  if (layout === "HELIX") {
    const cardsPerTurn = 12;
    const angleStep = TAU / cardsPerTurn;
    const turns = count / cardsPerTurn;
    const radiusX = Math.min(0.34 * width, 300);
    const hSpan = Math.max(0, height - cardHeight - 40);
    let frontScale = 0.85;
    const pitchPerTurn = hSpan / Math.max(0.001, turns);
    const requiredPitch = 1.15 * cardHeight * frontScale;
    if (pitchPerTurn < requiredPitch) {
      frontScale = clamp(pitchPerTurn / (1.15 * cardHeight), 0.55, 0.85);
    }
    if (radiusX * angleStep < 1.15 * cardWidth * frontScale) {
      frontScale = clamp(
        (radiusX * angleStep) / (1.15 * cardWidth),
        0.55,
        frontScale,
      );
    }

    const startY = cy - hSpan / 2;
    for (let index = 0; index < count; index += 1) {
      const angle = index * angleStep + phase;
      const z = clamp(Math.cos(angle), -1, 1);
      const target = targets[index];
      target.rendered = true;
      target.x = cx + radiusX * Math.sin(angle);
      target.y = startY + (index / Math.max(1, count - 1)) * hSpan;
      target.rot = 0;
      target.scale = clamp(
        0.55 + (frontScale - 0.55) * ((z + 1) / 2),
        z < 0 ? 0.35 : 0.55,
        z < 0 ? 0.55 : frontScale,
      );
      if (z < 0) target.scale = Math.min(target.scale, 0.55);
      target.opacity = z >= 0 ? 0.55 + 0.45 * z : 0.12;
      if (z < 0) target.opacity = Math.min(target.opacity, 0.18);
      target.zIndex = Math.round((z + 1) * 50);
      target.pointerEvents = z >= 0;
      target.focus = (z + 1) / 2;
      renderedIndices.push(index);
    }
    return { targets, renderedIndices };
  }

  if (layout === "BARREL") {
    const rows = 3;
    const perRow = Math.ceil(count / rows);
    const radiusX = Math.min(0.36 * width, 320);
    let frontScale = viewportWidth < 640 ? 0.7 : 0.85;
    if (radiusX * (TAU / perRow) < 1.15 * cardWidth * frontScale) frontScale = 0.75;
    if (radiusX * (TAU / perRow) < 1.15 * cardWidth * frontScale) {
      frontScale = clamp(
        (radiusX * (TAU / perRow)) / (1.15 * cardWidth),
        0.55,
        0.75,
      );
    }

    const rowSpacing = cardHeight * frontScale * 1.2;
    const startY = cy - ((rows - 1) * rowSpacing) / 2;
    const renderedCount = reducedCards ? Math.max(12, Math.floor(count * 0.75)) : count;
    const renderedSet = new Set(evenlySpaced(count, renderedCount));

    for (let index = 0; index < count; index += 1) {
      if (!renderedSet.has(index)) continue;
      const row = index % rows;
      const j = Math.floor(index / rows);
      const angle = (j / perRow) * TAU + phase + row * (Math.PI / perRow);
      const z = clamp(Math.cos(angle), -1, 1);
      const target = targets[index];
      target.rendered = true;
      target.x = cx + radiusX * Math.sin(angle);
      target.y = startY + row * rowSpacing;
      target.rot = 0;
      target.scale = clamp(
        0.55 + (frontScale - 0.55) * ((z + 1) / 2),
        z < 0 ? 0.35 : 0.55,
        z < 0 ? 0.55 : frontScale,
      );
      if (z < 0) target.scale = Math.min(target.scale, 0.55);
      target.opacity = z >= 0 ? 0.55 + 0.45 * z : 0.12;
      if (z < 0) target.opacity = Math.min(target.opacity, 0.18);
      target.zIndex = Math.round((z + 1) * 50);
      target.pointerEvents = z >= 0;
      target.focus = (z + 1) / 2;
      renderedIndices.push(index);
    }
    return { targets, renderedIndices };
  }

  // SPHERE — full quaternion rotation; no clamped yaw/pitch or 2D wiggle.
  const renderedCount = viewportWidth >= 1024 ? 24 : 16;
  const renderedSet = new Set(
    evenlySpaced(
      count,
      reducedCards ? Math.max(12, renderedCount * 0.75) : renderedCount,
    ),
  );
  const radius = Math.max(
    0,
    0.5 * Math.min(width, height) - cardHeight * 0.35 - 8,
  );

  for (let index = 0; index < count; index += 1) {
    if (!renderedSet.has(index)) continue;
    const source = FIBONACCI_POINTS[index];
    const point = quatRotate(orientation, source);
    const z = clamp(point.z, -1, 1);
    const perspectiveFactor = 1 / (1 - 0.25 * z);
    const target = targets[index];
    target.rendered = true;
    target.x = cx + point.x * radius * perspectiveFactor;
    target.y = cy + point.y * radius * perspectiveFactor;
    target.rot = 0;
    target.scale = 0.4 + 0.15 * (z + 1);
    target.opacity = z >= 0 ? 0.55 + 0.45 * z : 0.12;
    if (z < 0) {
      target.scale = Math.min(target.scale, 0.55);
      target.opacity = Math.min(target.opacity, 0.18);
    }
    target.zIndex = Math.round((z + 1) * 50);
    target.pointerEvents = z >= 0;
    target.focus = (z + 1) / 2;
    renderedIndices.push(index);
  }
  return { targets, renderedIndices };
}

function readTranslateXY(transform: string) {
  const match = transform.match(
    /translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px,\s*0(?:px)?\)/,
  );
  return { x: Number(match?.[1] ?? 0), y: Number(match?.[2] ?? 0) };
}

function writeTranslateXY(transform: string, x: number, y: number) {
  return transform.replace(
    /translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px,\s*0(?:px)?\)/,
    `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
  );
}

function relaxRenderedCards(buttons: HTMLButtonElement[]) {
  const active = buttons.filter(
    (button) =>
      button.style.visibility === "visible" &&
      Number(button.style.opacity || 0) > 0.4,
  );
  if (active.length < 2) return;

  for (let iteration = 0; iteration < 12; iteration += 1) {
    // Read all rendered rectangles first.
    const rects = active.map((button) => button.getBoundingClientRect());
    const shifts = active.map(() => ({ x: 0, y: 0 }));
    let changed = false;

    for (let a = 0; a < active.length; a += 1) {
      for (let b = a + 1; b < active.length; b += 1) {
        const first = rects[a];
        const second = rects[b];
        const overlapX =
          Math.min(first.right, second.right) - Math.max(first.left, second.left);
        const overlapY =
          Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
        if (overlapX <= 0 || overlapY <= 0) continue;

        // Fully separating penetration is stronger than merely reaching the
        // 6% violation threshold. CSS rendered rectangles include Z rotation.

        if (overlapX < overlapY) {
          const direction =
            first.left + first.width / 2 < second.left + second.width / 2 ? -1 : 1;
          const amount = overlapX / 2;
          shifts[a].x += direction * amount;
          shifts[b].x -= direction * amount;
        } else {
          const direction =
            first.top + first.height / 2 < second.top + second.height / 2 ? -1 : 1;
          const amount = overlapY / 2;
          shifts[a].y += direction * amount;
          shifts[b].y -= direction * amount;
        }
        changed = true;
      }
    }

    if (!changed) break;

    // Write only colliding cards after all reads, preserving the one
    // `translate3d + rotate(Z) + scale` transform per card.
    for (let index = 0; index < active.length; index += 1) {
      if (!shifts[index].x && !shifts[index].y) continue;
      const button = active[index];
      const current = readTranslateXY(button.style.transform);
      const nextX = current.x + shifts[index].x;
      const nextY = current.y + shifts[index].y;
      button.style.transform = writeTranslateXY(button.style.transform, nextX, nextY);
    }
  }
}

function clampRenderedInside(
  buttons: HTMLButtonElement[],
  bounds: DOMRect,
  allowBottomClip = false,
) {
  const rendered = buttons.filter(
    (button) =>
      button.style.visibility === "visible" &&
      button.style.opacity !== "0",
  );
  if (!rendered.length) return;

  const rects = rendered.map((button) => button.getBoundingClientRect());
  const writes = rendered.map((button, index) => {
    const rect = rects[index];
    let dx = 0;
    let dy = 0;
    const left = bounds.left + 1;
    const right = bounds.right - 1;
    const top = bounds.top + 1;
    const bottom = allowBottomClip ? Number.POSITIVE_INFINITY : bounds.bottom - 1;

    if (rect.left < left) dx = left - rect.left;
    else if (rect.right > right) dx = right - rect.right;
    if (rect.top < top) dy = top - rect.top;
    else if (rect.bottom > bottom) dy = bottom - rect.bottom;

    const current = readTranslateXY(button.style.transform);
    return { button, dx, dy, current };
  });

  for (const { button, dx, dy, current } of writes) {
    if (!dx && !dy) continue;
    button.style.transform = writeTranslateXY(
      button.style.transform,
      current.x + dx,
      current.y + dy,
    );
  }
}

function createRenderedStyle(): RenderedStyle {
  return {
    x: Number.NaN,
    y: Number.NaN,
    rot: Number.NaN,
    scale: Number.NaN,
    opacity: Number.NaN,
    blur: Number.NaN,
    filter: "",
    zIndex: -1,
    visibility: "",
    pointerEvents: "",
    willChange: "",
  };
}

if (import.meta.env.DEV && typeof window !== "undefined") {
  window.__checkOverlap = () => {
    const cards = [...document.querySelectorAll<HTMLButtonElement>(".skill-card")]
      .map((button) => {
        const rect = button.getBoundingClientRect();
        const style = getComputedStyle(button);
        return {
          name: button.getAttribute("aria-label") ?? "unknown",
          rect,
          area: rect.width * rect.height,
          rendered:
            style.visibility === "visible" && Number(style.opacity) > 0.4,
        };
      })
      .filter((card) => card.rendered && card.area > 0);

    const violations: Array<{
      a: string;
      b: string;
      overlapArea: number;
      overlapFraction: number;
      threshold: number;
    }> = [];

    for (let a = 0; a < cards.length; a += 1) {
      for (let b = a + 1; b < cards.length; b += 1) {
        const first = cards[a];
        const second = cards[b];
        const overlapWidth = Math.max(
          0,
          Math.min(first.rect.right, second.rect.right) -
            Math.max(first.rect.left, second.rect.left),
        );
        const overlapHeight = Math.max(
          0,
          Math.min(first.rect.bottom, second.rect.bottom) -
            Math.max(first.rect.top, second.rect.top),
        );
        const overlapArea = overlapWidth * overlapHeight;
        const smallerArea = Math.min(first.area, second.area);
        const threshold = 0.06 * smallerArea;
        if (overlapArea >= threshold && overlapArea > 0) {
          const violation = {
            a: first.name,
            b: second.name,
            overlapArea,
            overlapFraction: overlapArea / smallerArea,
            threshold,
          };
          violations.push(violation);
          console.error("[__checkOverlap]", violation);
        }
      }
    }

    if (!violations.length) console.log("[__checkOverlap] no violations");
    return violations;
  };
}

declare global {
  interface Window {
    __checkOverlap?: () => Array<{
      a: string;
      b: string;
      overlapArea: number;
      overlapFraction: number;
      threshold: number;
    }>;
  }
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
  const [performanceMode, setPerformanceMode] = useState(false);

  const controls = useRef<Controls>({
    rotY: 0,
    rotX: 0,
    velY: 0,
    velX: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    touchAxis: null,
  });
  const orientationRef = useRef<Quaternion>({ ...IDENTITY_QUATERNION });
  const sphereAutoTimeRef = useRef(0);
  const snapTargetRef = useRef<number | null>(null);
  const snapFromRef = useRef(0);
  const snapElapsedRef = useRef(0);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cardStates = useRef<CardState[]>(
    showcaseTools.map(() => ({ x: 0, y: 0, rot: 0, scale: 1, opacity: 0, blur: 0 })),
  );
  const renderedStyles = useRef<RenderedStyle[]>(
    showcaseTools.map(() => createRenderedStyle()),
  );
  const sizeRef = useRef<Size>({
    width: 0,
    height: 0,
    cardWidth: 104,
    cardHeight: 138,
    viewportWidth: 1440,
  });
  const selectedRef = useRef<number | null>(null);
  const layoutRef = useRef<Layout>(layout);
  const fxRef = useRef(fx);
  const reduceRef = useRef(reduce === true);

  const tools = showcaseTools;
  const selectedTool = selected !== null ? tools[selected] : null;
  const renderedFx = fx && !performanceMode;
  const fallback = reduce === true || webgl === false;
  const loading = webgl === null;

  useEffect(() => setWebgl(supportsWebGL()), []);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  useEffect(() => {
    layoutRef.current = layout;
    snapTargetRef.current = null;
    setSelected(null);
    selectedRef.current = null;
  }, [layout]);
  useEffect(() => {
    fxRef.current = renderedFx;
  }, [renderedFx]);
  useEffect(() => {
    reduceRef.current = reduce === true;
    if (reduce) {
      controls.current.velY = 0;
      controls.current.velX = 0;
      snapTargetRef.current = null;
    }
  }, [reduce]);
  useEffect(() => {
    if (selected !== null && selected >= tools.length) setSelected(null);
  }, [selected, tools.length]);

  useEffect(() => {
    if (fallback || !active) return;
    const stage = ref.current;
    if (!stage) return;

    let measureTimer = 0;
    const measure = () => {
      const firstCard = cardRefs.current.find(Boolean);
      const viewportWidth = typeof window === "undefined" ? 1440 : window.innerWidth;
      const fallbackMetrics = metricsFor(viewportWidth);
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      sizeRef.current = {
        width,
        height,
        cardWidth: firstCard?.offsetWidth || fallbackMetrics.cardWidth,
        cardHeight: firstCard?.offsetHeight || fallbackMetrics.cardHeight,
        viewportWidth,
      };

      const cx = width / 2;
      const cy = height / 2;
      for (const state of cardStates.current) {
        if (!Number.isFinite(state.x) || (state.x === 0 && state.y === 0)) {
          state.x = cx;
          state.y = cy;
        }
      }
    };
    const scheduleMeasure = () => {
      window.clearTimeout(measureTimer);
      measureTimer = window.setTimeout(measure, 120);
    };

    measure();
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(stage);
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    let frame = 0;
    let last = performance.now();
    let slowSince: number | null = null;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const rawDtMs = Math.max(0, now - last);
      const dtMs = Math.min(rawDtMs, 50);
      const delta = Math.min(rawDtMs / 1000, 0.05);
      last = now;

      const { width, height, cardWidth, cardHeight, viewportWidth } = sizeRef.current;
      if (!width || !height) return;

      const control = controls.current;
      const currentLayout = layoutRef.current;
      const reduceMotion = reduceRef.current;

      if (currentLayout === "SPHERE") {
        // Apply accumulated trackball velocity first, then slow auto-rotation.
        if (Math.abs(control.velY) > 0.00001 || Math.abs(control.velX) > 0.00001) {
          const inertia = quatMultiply(
            quatMultiply(
              quatFromAxisAngle({ x: 0, y: 1, z: 0 }, control.velY),
              quatFromAxisAngle({ x: 1, y: 0, z: 0 }, control.velX),
            ),
            orientationRef.current,
          );
          orientationRef.current = quatNormalize(inertia);
          control.velY *= FRICTION;
          control.velX *= FRICTION;
        } else if (!control.dragging && !reduceMotion) {
          // no-op; auto rotation below handles idle drift
        }

        if (!control.dragging && !reduceMotion) {
          sphereAutoTimeRef.current += delta;
          const t = sphereAutoTimeRef.current;
          const pitchNow = 0.55 * Math.sin(0.15 * t);
          const pitchBefore = 0.55 * Math.sin(0.15 * (t - delta));
          const pitchDelta = pitchNow - pitchBefore;
          const auto = quatMultiply(
            quatMultiply(
              quatFromAxisAngle({ x: 0, y: 1, z: 0 }, SPHERE_YAW_SPEED * delta),
              quatFromAxisAngle({ x: 1, y: 0, z: 0 }, pitchDelta),
            ),
            quatMultiply(
              quatFromAxisAngle({ x: 0, y: 0, z: 1 }, 0.03 * delta),
              orientationRef.current,
            ),
          );
          orientationRef.current = quatNormalize(auto);
        }
      } else if (currentLayout === "RING") {
        if (snapTargetRef.current !== null) {
          const target = snapTargetRef.current;
          if (reduceMotion) {
            control.rotY = target;
            snapTargetRef.current = null;
          } else {
            snapElapsedRef.current += dtMs;
            const progress = clamp(snapElapsedRef.current / 400, 0, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            control.rotY = snapFromRef.current + (target - snapFromRef.current) * eased;
            if (progress >= 1) {
              control.rotY = target;
              snapTargetRef.current = null;
            }
          }
        } else {
          control.rotY += control.velY;
          control.velY *= FRICTION;
          if (!control.dragging && !reduceMotion) control.rotY += delta * currentRingStep() * RING_SPEED;
          control.velX = 0;
        }
      } else {
        // HELIX / BARREL — shared slow clockwise phase in every row/turn.
        control.rotY += control.velY;
        control.velY *= FRICTION;
        control.velX = 0;
        if (!control.dragging && !reduceMotion) control.rotY += OMEGA * delta;
      }

      const { targets, renderedIndices } = buildTargets({
        layout: currentLayout,
        width,
        height,
        cardWidth,
        cardHeight,
        viewportWidth,
        phase: control.rotY,
        orientation: orientationRef.current,
        reducedCards: performanceMode,
      });

      if (rawDtMs > 24) {
        if (slowSince === null) slowSince = now;
        else if (now - slowSince > 1000 && !performanceMode) {
          slowSince = null;
          setPerformanceMode(true);
          setFx(false);
        }
      } else {
        slowSince = null;
      }

      applyFx(targets, renderedIndices, fxRef.current, viewportWidth < 640 ? 1.5 : 3);

      const smoothing = reduceMotion ? 1 : 1 - Math.exp(-dtMs / SMOOTHING_MS);
      const writes: StyleWrite[] = [];
      const attributeWrites: Array<{
        button: HTMLButtonElement;
        name: "tabIndex" | "frontmost";
        value: string | number;
      }> = [];

      // READ first, WRITE after. No per-card DOM reads happen in this loop.
      for (let index = 0; index < tools.length; index += 1) {
        const button = cardRefs.current[index];
        if (!button) continue;

        const state = cardStates.current[index];
        const target = targets[index];
        if (state.x === 0 && state.y === 0) {
          state.x = width / 2;
          state.y = height / 2;
        }

        state.x += (target.x - state.x) * smoothing;
        state.y += (target.y - state.y) * smoothing;
        state.rot += (target.rot - state.rot) * smoothing;
        state.scale += (target.scale - state.scale) * smoothing;
        state.opacity += (target.opacity - state.opacity) * smoothing;
        state.blur += (target.blur - state.blur) * smoothing;

        const xRounded = Math.round(state.x * 10) / 10;
        const yRounded = Math.round(state.y * 10) / 10;
        const rotRounded = Math.round(state.rot * (180 / Math.PI) * 1000) / 1000;
        const scaleRounded = Math.round(state.scale * 1000) / 1000;
        const outputX = Math.round((xRounded - cardWidth / 2) * 10) / 10;
        const outputY = Math.round((yRounded - cardHeight / 2) * 10) / 10;
        const opacity = clamp(state.opacity, 0, 1);
        const opacityRounded = Math.round(opacity * 1000) / 1000;
        const blur = Math.round(clamp(state.blur, 0, 3) * 2) / 2;
        const brightness = fxRef.current ? 1 - (1 - target.focus) * 0.28 : 1;
        const filterParts: string[] = [];
        if (blur > 0) filterParts.push(`blur(${blur.toFixed(1)}px)`);
        if (fxRef.current && brightness < 0.99) filterParts.push(`brightness(${brightness.toFixed(3)})`);
        const filter = filterParts.length ? filterParts.join(" ") : "none";
        const visible = opacity > 0.01 && target.rendered;
        const visibility = visible ? "visible" : "hidden";
        const pointerEvents = target.pointerEvents && visible ? "auto" : "none";
        const willChange = visible ? "transform" : "auto";
        const targetZIndex = target.rendered ? target.zIndex : 0;
        const lastRendered = renderedStyles.current[index];

        const transformChanged =
          !Number.isFinite(lastRendered.x) ||
          Math.abs(lastRendered.x - xRounded) > 0.1 ||
          Math.abs(lastRendered.y - yRounded) > 0.1 ||
          Math.abs(lastRendered.rot - rotRounded) > 0.005 ||
          Math.abs(lastRendered.scale - scaleRounded) > 0.005;

        if (transformChanged) {
          lastRendered.x = xRounded;
          lastRendered.y = yRounded;
          lastRendered.rot = rotRounded;
          lastRendered.scale = scaleRounded;
          const transform = `translate3d(${outputX.toFixed(1)}px, ${outputY.toFixed(
            1,
          )}px, 0) rotate(${rotRounded.toFixed(3)}deg) scale(${scaleRounded.toFixed(4)})`;
          writes.push({ button, property: "transform", value: transform });
        }

        if (
          !Number.isFinite(lastRendered.opacity) ||
          Math.abs(lastRendered.opacity - opacityRounded) > 0.005
        ) {
          lastRendered.opacity = opacityRounded;
          writes.push({ button, property: "opacity", value: opacityRounded.toFixed(3) });
        }

        if (
          !Number.isFinite(lastRendered.blur) ||
          Math.abs(lastRendered.blur - blur) > 0.05 ||
          lastRendered.filter !== filter
        ) {
          lastRendered.blur = blur;
          lastRendered.filter = filter;
          writes.push({ button, property: "filter", value: filter });
        }

        if (lastRendered.zIndex !== targetZIndex) {
          lastRendered.zIndex = targetZIndex;
          writes.push({ button, property: "zIndex", value: String(targetZIndex) });
        }

        if (lastRendered.visibility !== visibility) {
          lastRendered.visibility = visibility;
          writes.push({ button, property: "visibility", value: visibility });
        }

        if (lastRendered.pointerEvents !== pointerEvents) {
          lastRendered.pointerEvents = pointerEvents;
          writes.push({ button, property: "pointerEvents", value: pointerEvents });
        }

        if (lastRendered.willChange !== willChange) {
          lastRendered.willChange = willChange;
          writes.push({ button, property: "willChange", value: willChange });
        }

        attributeWrites.push({ button, name: "tabIndex", value: visible ? 0 : -1 });
        attributeWrites.push({
          button,
          name: "frontmost",
          value: currentLayout === "RING" && target.focus > 0.9 ? "true" : "false",
        });
      }

      for (const write of writes) {
        (write.button.style[write.property] as string) = write.value;
      }
      for (const write of attributeWrites) {
        if (write.name === "tabIndex") write.button.tabIndex = Number(write.value);
        else write.button.dataset.frontmost = String(write.value);
      }

      const renderedButtons = cardRefs.current.filter(
        (button): button is HTMLButtonElement => button !== null,
      );
      relaxRenderedCards(renderedButtons);
      const stageRect = stage.getBoundingClientRect();
      clampRenderedInside(
        renderedButtons,
        stageRect,
        currentLayout === "RING",
      );
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      window.clearTimeout(measureTimer);
    };
  }, [active, fallback, performanceMode, reduce, ref, tools.length]);

  function currentRingStep() {
    const { width, cardWidth } = sizeRef.current;
    const radius = Math.max(1, Math.min(0.46 * width, 1.0 * sizeRef.current.height));
    return (cardWidth * 1.28) / radius;
  }

  const startSnap = (target: number) => {
    if (reduceRef.current) {
      controls.current.rotY = target;
      snapTargetRef.current = null;
      return;
    }
    snapTargetRef.current = target;
    snapFromRef.current = controls.current.rotY;
    snapElapsedRef.current = 0;
    controls.current.velY = 0;
    controls.current.velX = 0;
  };

  const snapCardToTop = (index: number) => {
    if (layout !== "RING" || !tools.length) return;
    const step = currentRingStep();
    // `θ_i = i·step + phase`; `θ_i = 0` when `phase = −i·step`.
    startSnap(-index * step);
  };

  const rotateOneStep = (direction: 1 | -1) => {
    const control = controls.current;
    if (layout === "RING") {
      startSnap((snapTargetRef.current ?? control.rotY) + direction * currentRingStep());
    } else if (layout === "SPHERE") {
      // Keyboard one-step around screen Y; no clamping.
      const amount = direction * (Math.PI / 8);
      orientationRef.current = quatNormalize(
        quatMultiply(quatFromAxisAngle({ x: 0, y: 1, z: 0 }, amount), orientationRef.current),
      );
      control.velY = 0;
      control.velX = 0;
    } else if (layout === "BARREL") {
      const countInRow = Math.max(1, Math.ceil(tools.length / 3));
      const amount = direction * (TAU / countInRow) * 0.12;
      control.velY += amount;
    } else {
      control.velY += direction * 0.12;
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    control.dragging = true;
    control.moved = 0;
    control.lastX = event.clientX;
    control.lastY = event.clientY;
    control.velY = 0;
    control.velX = 0;
    control.touchAxis = null;
    snapTargetRef.current = null;

    const deferTouchCapture = event.pointerType === "touch";
    if (!deferTouchCapture) event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    if (!control.dragging) return;

    const dx = event.clientX - control.lastX;
    const dy = event.clientY - control.lastY;
    const touch = event.pointerType === "touch";
    const movement = Math.hypot(dx, dy);
    control.moved += movement;

    if (movement > 2 && selectedRef.current !== null) {
      selectedRef.current = null;
      setSelected(null);
    }

    if (touch) {
      if (control.touchAxis === null) {
        if (Math.abs(dx) + Math.abs(dy) < 4) return;
        control.touchAxis = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
      }

      if (layout !== "SPHERE" && control.touchAxis === "vertical") {
        // Leave vertical gestures to page scrolling.
        control.dragging = false;
        return;
      }
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }

    if (layout === "RING") {
      const radius = Math.max(
        1,
        Math.min(0.46 * sizeRef.current.width, sizeRef.current.height),
      );
      control.velY = dx / radius;
    } else if (layout === "SPHERE") {
      const angularStep = touch ? 0.0072 : 0.006;
      control.velY = dx * angularStep;
      control.velX = dy * angularStep;
    } else {
      const angularStep = touch ? 0.0072 : 0.006;
      control.velY = dx * angularStep;
      control.velX = 0;
    }

    control.lastX = event.clientX;
    control.lastY = event.clientY;
  };

  const endDrag = (event?: React.PointerEvent<HTMLDivElement>) => {
    controls.current.dragging = false;
    controls.current.touchAxis = null;
    if (event?.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (layout !== "RING") return;
    const rawDelta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!rawDelta) return;
    event.preventDefault();

    const control = controls.current;
    const stageWidth = sizeRef.current.width || event.currentTarget.clientWidth;
    const unitScale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stageWidth : 1;
    const radius = Math.max(1, Math.min(0.46 * sizeRef.current.width, sizeRef.current.height));
    control.velY = 0;
    control.rotY += (rawDelta * unitScale) / radius;
    snapTargetRef.current = null;
  };

  const changeLayout = (next: Layout) => {
    if (next === layout) return;
    setLayout(next);
    setSelected(null);
    selectedRef.current = null;
    snapTargetRef.current = null;
  };

  const handleCardClick = (index: number) => {
    const control = controls.current;
    if (control.moved >= CLICK_DISTANCE) return;

    if (layout === "RING") {
      selectedRef.current = index;
      setSelected(index);
      snapCardToTop(index);
      return;
    }

    const next = selectedRef.current === index ? null : index;
    selectedRef.current = next;
    setSelected(next);
  };

  return (
    <div className="w-full">
      <p className="mono-label mb-3 text-[9px] text-muted/70">FIG. 02 — {tools.length} TOOLS</p>

      <div
        ref={ref}
        id="skills-stage"
        className="relative h-[420px] w-full cursor-grab select-none overflow-hidden p-4 active:cursor-grabbing sm:h-[460px] lg:h-[520px]"
        style={{ touchAction: "pan-y", userSelect: "none" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={handleWheel}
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
          <div className="absolute inset-0">
            {tools.map((tool, index) => (
              <button
                key={tool.name}
                ref={(element) => {
                  cardRefs.current[index] = element;
                }}
                type="button"
                data-active={selected === index}
                data-ring={layout === "RING"}
                className="skill-card absolute h-[104px] w-[78px] gap-2 p-2 opacity-0 sm:h-[122px] sm:w-[92px] sm:gap-2.5 sm:p-3 lg:h-[138px] lg:w-[104px] lg:gap-3 lg:p-3.5"
                style={
                  {
                    transformOrigin: "center center",
                    background: RING_PALETTE[index % RING_PALETTE.length],
                    "--logo-accent": index % 2 === 0 ? "#e8a3ad" : "#f3edee",
                  } as React.CSSProperties
                }
                aria-label={`${tool.name}, ${tool.category}`}
                aria-pressed={selected === index}
                draggable={false}
                onDragStart={(event) => event.preventDefault()}
                onClick={(event) => {
                  event.stopPropagation();
                  handleCardClick(index);
                }}
                onKeyDown={(event) => {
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
                }}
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

      {/* Mode switcher UI intentionally preserved. */}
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

      {infoOpen ? <p id="gallery-info" className="mt-3 text-[11px] leading-relaxed text-muted">Drag horizontally to spin; click a card to bring it to the top. Arrow keys rotate one step. Vertical touch scrolling still scrolls the page.</p> : null}

      <div className="mt-4 flex min-h-[32px] items-center justify-between gap-4 border-t border-line pt-3">
        {selectedTool ? (
          <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-paper">
            {selectedTool.name}<span className="mx-2 text-wine-bright/60">·</span><span className="text-muted">{selectedTool.category}</span>
          </p>
        ) : <p className="font-mono text-[10px] text-muted/60">Select a card to see its tool and group</p>}
        {selectedTool ? <button type="button" onClick={() => setSelected(null)} aria-label="Clear selected tool" className="shrink-0 text-muted transition-colors hover:text-paper"><CloseIcon className="h-3.5 w-3.5" /></button> : null}
      </div>
    </div>
  );
}
