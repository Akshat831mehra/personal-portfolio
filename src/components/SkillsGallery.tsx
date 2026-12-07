import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import * as THREE from "three";
import { showcaseTools } from "../data/content";
import { useDeviceProfile } from "../hooks/useDeviceProfile";
import { useRenderActive } from "../hooks/useRenderActive";
import { supportsWebGL } from "../lib/webgl";
import { Logo } from "./Logo";
import { CloseIcon } from "./ui/Icons";

const LAYOUTS = ["HELIX", "BARREL", "RING", "SPHERE"] as const;
type Layout = (typeof LAYOUTS)[number];

const MOBILE_TOOLS = new Set([
  "AWS",
  "EKS",
  "ECS Fargate",
  "ECR",
  "Secrets Manager",
  "CloudWatch",
  "Route 53",
  "Azure",
  "Azure DevOps",
  "Docker",
  "Kubernetes",
  "Jenkins",
  "Terraform",
  "Ansible",
  "Python",
  "Prometheus",
  "Grafana",
  "PostgreSQL",
  "Kafka",
  "Linux",
]);

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const FOV = 50;

type Controls = {
  rotY: number;
  velY: number;
  dragging: boolean;
  lastX: number;
  lastY: number;
  moved: number;
  px: number;
  py: number;
};

function createControls(): Controls {
  return {
    rotY: 0.16,
    velY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    px: 0,
    py: 0,
  };
}

function layoutPosition(
  index: number,
  count: number,
  layout: Layout,
  compact: boolean,
) {
  const radius = compact ? 2.6 : 3.35;

  if (layout === "HELIX") {
    const turns = 2.35;
    const angle = (index / Math.max(1, count - 1)) * Math.PI * 2 * turns;
    const y = (index / Math.max(1, count - 1) - 0.5) * (compact ? 3.4 : 4.2);
    return new THREE.Vector3(
      Math.cos(angle) * radius * 0.86,
      y,
      Math.sin(angle) * radius * 0.86,
    );
  }

  if (layout === "BARREL") {
    const rows = 3;
    const row = index % rows;
    const column = Math.floor(index / rows);
    const columns = Math.ceil(count / rows);
    const angle = (column / columns) * Math.PI * 2;
    return new THREE.Vector3(
      Math.cos(angle) * radius * 0.95,
      (row - 1) * 1.28,
      Math.sin(angle) * radius * 0.95,
    );
  }

  if (layout === "RING") {
    const angle = (index / count) * Math.PI * 2;
    return new THREE.Vector3(
      Math.cos(angle) * radius * 1.14,
      0,
      Math.sin(angle) * radius * 1.14,
    );
  }

  const y = 1 - ((index + 0.5) / count) * 2;
  const ring = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = index * GOLDEN_ANGLE;
  return new THREE.Vector3(
    Math.cos(theta) * ring * radius,
    y * radius,
    Math.sin(theta) * ring * radius,
  );
}

function layoutNormal(position: THREE.Vector3, layout: Layout) {
  if (layout === "SPHERE") return position.clone().normalize();
  // A ring reads as a full ellipse only when every card faces the camera;
  // the other layouts keep their cards tangent to the surface.
  if (layout === "RING") return new THREE.Vector3(0, 0, 1);
  return new THREE.Vector3(position.x, 0, position.z).normalize();
}

function layoutTilt(layout: Layout) {
  if (layout === "RING") return 0.92;
  if (layout === "BARREL") return -0.12;
  if (layout === "HELIX") return -0.06;
  return -0.03;
}

function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function Atmosphere({
  count,
  tilt,
}: {
  count: number;
  tilt: number;
}) {
  const points = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const random = seededRandom(7291);
    const array = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const radius = 4.4 + random() * 4.2;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      array[index * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      array[index * 3 + 1] = Math.cos(phi) * radius * 0.72;
      array[index * 3 + 2] =
        Math.sin(phi) * Math.sin(theta) * radius * 0.6 - 1.4;
    }
    return array;
  }, [count]);

  useFrame((_, delta) => {
    const node = points.current;
    if (!node) return;
    const step = Math.min(delta, 0.05);
    node.rotation.y += step * 0.028;
    node.rotation.x += (tilt * 0.35 - node.rotation.x) * step * 0.6;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.032}
        color="#b23a48"
        transparent
        opacity={0.5}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
        toneMapped={false}
      />
    </points>
  );
}

export default function SkillsGallery() {
  const reduce = useReducedMotion();
  const { isMobile, tier, maxDpr } = useDeviceProfile();
  const { ref, active } = useRenderActive<HTMLDivElement>();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [layout, setLayout] = useState<Layout>("SPHERE");
  const [fx, setFx] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);

  const controls = useRef<Controls>(createControls());
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const sizeRef = useRef({ width: 0, height: 0 });
  const selectedRef = useRef<number | null>(null);
  const compact = isMobile;

  useEffect(() => {
    setWebgl(supportsWebGL());
  }, []);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  const tools = useMemo(
    () =>
      compact
        ? showcaseTools.filter((tool) => MOBILE_TOOLS.has(tool.name))
        : showcaseTools,
    [compact],
  );

  const positions = useMemo(
    () =>
      tools.map((_, index) =>
        layoutPosition(index, tools.length, layout, compact),
      ),
    [compact, layout, tools],
  );

  const normals = useMemo(
    () => positions.map((position) => layoutNormal(position, layout)),
    [layout, positions],
  );

  const tilt = layoutTilt(layout);
  const fallback = reduce === true || webgl === false;
  const selectedTool = selected !== null ? tools[selected] : null;

  useEffect(() => {
    if (selected !== null && selected >= tools.length) setSelected(null);
  }, [selected, tools.length]);

  // Project the 3D sphere onto the DOM every frame. Keeping the cards as real
  // buttons (instead of CSS3D-transformed HTML) keeps type crisp, clicks
  // reliable and the whole thing cheap enough to run at 60fps.
  useEffect(() => {
    if (fallback || !active) return;
    const stage = ref.current;
    if (!stage) return;

    const measure = () => {
      sizeRef.current = {
        width: stage.clientWidth,
        height: stage.clientHeight,
      };
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(stage);

    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;

      const control = controls.current;
      const selectedIndex = selectedRef.current;
      const { width, height } = sizeRef.current;
      if (!width || !height) return;

      if (selectedIndex !== null && !control.dragging) {
        const target = positions[selectedIndex];
        if (target) {
          const desired = Math.atan2(-target.x, target.z);
          let difference = desired - control.rotY;
          difference = Math.atan2(
            Math.sin(difference),
            Math.cos(difference),
          );
          control.rotY += difference * (1 - Math.exp(-3.6 * delta));
        }
        control.velY = 0;
      } else if (!control.dragging) {
        control.rotY += delta * 0.1;
      }

      control.rotY += control.velY;
      control.velY *= Math.pow(0.93, delta * 60);

      const rotateY = control.rotY + control.px * 0.06;
      const rotateX = tilt - control.py * 0.05;
      const cosY = Math.cos(rotateY);
      const sinY = Math.sin(rotateY);
      const cosX = Math.cos(rotateX);
      const sinX = Math.sin(rotateX);

      const camZ = compact ? 8.4 : 9.2;
      const focal = height / 2 / Math.tan((FOV * Math.PI) / 360);
      const radius = compact ? 2.6 : 3.35;

      for (let index = 0; index < positions.length; index += 1) {
        const button = cardRefs.current[index];
        if (!button) continue;

        const base = positions[index];
        const normal = normals[index];

        const x1 = base.x * cosY + base.z * sinY;
        const z1 = -base.x * sinY + base.z * cosY;
        const y2 = base.y * cosX - z1 * sinX;
        const z2 = base.y * sinX + z1 * cosX;

        const denominator = Math.max(camZ - z2, 1.2);
        const scale3d = focal / denominator;
        const screenX = x1 * scale3d;
        const screenY = -y2 * scale3d;

        const nx = normal.x * cosY + normal.z * sinY;
        const nz1 = -normal.x * sinY + normal.z * cosY;
        const ny = normal.y * cosX - nz1 * sinX;
        const nz = normal.y * sinX + nz1 * cosX;

        const viewX = -x1;
        const viewY = -y2;
        const viewZ = camZ - z2;
        const viewLength = Math.hypot(viewX, viewY, viewZ) || 1;
        const facing =
          (nx * viewX + ny * viewY + nz * viewZ) / viewLength;

        const visible = facing > 0.02;
        const near = THREE.MathUtils.clamp(
          (z2 + radius) / (radius * 2),
          0,
          1,
        );
        const isSelected = selectedIndex === index;
        const opacity = fx
          ? Math.min(1, Math.max(0, (facing - 0.02) * 2.6)) *
            (0.26 + near * 0.74)
          : Math.min(1, 0.46 + near * 0.54);

        const scale =
          THREE.MathUtils.clamp(camZ / denominator, 0.66, 1.56) *
          (isSelected ? 1.08 : 1) *
          (compact ? 0.9 : 0.86) *
          (layout === "RING" ? 0.8 : 1);

        button.style.opacity = visible ? opacity.toFixed(3) : "0";
        button.style.visibility = visible ? "visible" : "hidden";
        button.style.filter =
          fx && visible
            ? `blur(${(Math.pow(1 - near, 2) * (compact ? 1.25 : 2.6)).toFixed(2)}px)`
            : "none";
        button.style.zIndex = String(
          isSelected ? 900 : 100 + Math.round(near * 700),
        );
        button.style.transform = `translate(-50%, -50%) translate3d(${screenX.toFixed(
          1,
        )}px, ${screenY.toFixed(1)}px, 0) scale(${scale.toFixed(
          3,
        )}) rotateY(${(-nx * 0.55).toFixed(3)}rad) rotateX(${(ny * 0.4).toFixed(
          3,
        )}rad)`;
        button.style.pointerEvents =
          visible && facing > 0.32 ? "auto" : "none";
        button.tabIndex = visible ? 0 : -1;
      }
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [active, compact, fallback, fx, layout, normals, positions, ref, tilt]);

  const basePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    control.dragging = true;
    control.moved = 0;
    control.lastX = event.clientX;
    control.lastY = event.clientY;
    control.velY = 0;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.pointerType === "mouse") {
      control.px = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      control.py = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    }

    if (!control.dragging) return;

    const dx = event.clientX - control.lastX;
    const dy = event.clientY - control.lastY;
    const touch = event.pointerType === "touch";

    if (!touch || Math.abs(dx) > Math.abs(dy)) {
      control.rotY += dx * (touch ? 0.0072 : 0.0056);
      control.velY = THREE.MathUtils.clamp(dx * 0.0012, -0.045, 0.045);
      control.moved += Math.abs(dx);
    }

    control.lastX = event.clientX;
    control.lastY = event.clientY;
  };

  const endDrag = (event?: ReactPointerEvent<HTMLDivElement>) => {
    controls.current.dragging = false;
    if (event?.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const resetParallax = () => {
    controls.current.dragging = false;
    controls.current.px = 0;
    controls.current.py = 0;
  };

  const changeLayout = (next: Layout) => {
    setLayout(next);
    setSelected(null);
    controls.current.velY = 0;
  };

  const handleCardClick = (index: number) => {
    if (controls.current.moved > 9) return;
    setSelected((current) => (current === index ? null : index));
  };

  const atmosphereCount = tier === "low" ? 90 : tier === "mid" ? 150 : 240;

  return (
    <div className="w-full">
      <div
        ref={ref}
        id="skills-stage"
        className="relative h-[420px] w-full select-none overflow-hidden sm:h-[520px] lg:h-[560px]"
        style={{ touchAction: "pan-y" }}
        onPointerDown={basePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={resetParallax}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(114,47,55,0.2),transparent_60%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-wine-bright/[0.13]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-wine-bright/[0.07]"
        />

        {webgl === null ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="sphere-skeleton h-[64%] w-[64%] rounded-full opacity-60" />
          </div>
        ) : fallback ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <img
              src="/skills-fallback.svg"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain p-2"
              draggable={false}
            />
          </div>
        ) : (
          <>
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              <Canvas
                dpr={[1, maxDpr]}
                camera={{ position: [0, 0, 9.2], fov: FOV, near: 0.1, far: 30 }}
                gl={{
                  antialias: false,
                  alpha: true,
                  powerPreference: "low-power",
                }}
                frameloop={active ? "always" : "never"}
                style={{ pointerEvents: "none" }}
              >
                <Atmosphere count={atmosphereCount} tilt={tilt} />
              </Canvas>
            </div>

            <div className="absolute inset-0">
              {tools.map((tool, index) => (
                <button
                  key={tool.name}
                  ref={(element) => {
                    cardRefs.current[index] = element;
                  }}
                  type="button"
                  data-active={selected === index}
                  className="skill-card absolute left-1/2 top-1/2 h-[104px] w-[86px] gap-2 p-2 opacity-0 sm:h-[126px] sm:w-[106px] sm:gap-2.5 sm:p-2.5"
                  style={{ transformOrigin: "center center" }}
                  aria-label={`${tool.name} — ${tool.category}`}
                  aria-pressed={selected === index}
                  onClick={(event) => {
                    event.stopPropagation();
                    handleCardClick(index);
                  }}
                  onFocus={() => {
                    if (controls.current.moved < 9) setSelected(index);
                  }}
                >
                  <Logo
                    name={tool.logo}
                    className="h-6 w-6 shrink-0 sm:h-7 sm:w-7"
                  />
                  <span className="max-w-full break-words px-0.5 text-center font-mono text-[8.5px] uppercase leading-[1.4] tracking-[0.07em] text-paper sm:text-[9.5px]">
                    {tool.name}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-1">
          <span className="mono-label text-[9px] text-muted/70">
            FIG. 02 —{" "}
            {tools.length === showcaseTools.length
              ? `${tools.length} TOOLS`
              : `${tools.length} OF ${showcaseTools.length} TOOLS`}
          </span>
          <span className="mono-label hidden text-[9px] text-muted/70 sm:block">
            {fallback ? "STATIC PREVIEW" : "LIVE 3D GALLERY"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
        <div className="flex items-center gap-4">
          <div
            className="flex flex-wrap items-center gap-2.5"
            role="group"
            aria-label="Gallery layout"
          >
            {LAYOUTS.map((item, index) => (
              <Fragment key={item}>
                {index > 0 ? (
                  <span
                    aria-hidden="true"
                    className="font-mono text-[10px] text-wine-bright/60"
                  >
                    |
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => changeLayout(item)}
                  aria-pressed={layout === item}
                  disabled={fallback}
                  className={`font-mono text-[10px] uppercase tracking-label transition-colors duration-300 ${
                    layout === item
                      ? "text-rose"
                      : "text-muted hover:text-paper"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {item}
                </button>
              </Fragment>
            ))}
          </div>
          <span className="mono-label hidden text-[9px] text-muted/50 lg:block">
            {isMobile ? "Swipe to spin" : "Drag to spin"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setFx((value) => !value)}
          aria-pressed={fx}
          disabled={fallback}
          className={`flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-label transition-colors ${
            fx
              ? "border-wine-bright/50 bg-wine/15 text-rose"
              : "border-line text-muted hover:border-wine-bright/40 hover:text-paper"
          } disabled:cursor-not-allowed disabled:opacity-40`}
        >
          FX
          <span className="text-[9px] opacity-80">{fx ? "ON" : "OFF"}</span>
        </button>
      </div>

      <div className="mt-4 flex min-h-[74px] items-center justify-between gap-4 border border-line bg-surface/30 px-4 py-3">
        {selectedTool ? (
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-wine-bright/40 bg-wine/10 text-rose">
              <Logo name={selectedTool.logo} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="mono-label text-[9px] text-rose">
                {selectedTool.category}
              </p>
              <p className="mt-1 truncate font-mono text-sm uppercase tracking-[0.1em] text-paper">
                {selectedTool.name}
              </p>
            </div>
          </div>
        ) : (
          <p className="mono-label text-[9px] leading-relaxed text-muted">
            Drag to spin · select a card to inspect
          </p>
        )}

        {selectedTool ? (
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="flex shrink-0 items-center gap-1.5 font-mono text-[9px] uppercase tracking-label text-muted transition-colors hover:text-paper"
          >
            Close <CloseIcon className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
