import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, PerformanceMonitor } from "@react-three/drei";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import * as THREE from "three";
import { lifecycleNodes } from "../data/content";
import { useDeviceProfile } from "../hooks/useDeviceProfile";
import { useRenderActive } from "../hooks/useRenderActive";
import { supportsWebGL } from "../lib/webgl";
import { CloseIcon } from "./ui/Icons";

const RADIUS = 2.08;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

type Controls = {
  rotY: number;
  rotX: number;
  velY: number;
  velX: number;
  dragging: boolean;
  px: number;
  py: number;
  moved: number;
  lastX: number;
  lastY: number;
};

function createControls(): Controls {
  return {
    rotY: 0,
    rotX: -0.07,
    velY: 0,
    velX: 0,
    dragging: false,
    px: 0,
    py: 0,
    moved: 0,
    lastX: 0,
    lastY: 0,
  };
}

function makeParticleGeometry(count: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const white = new THREE.Color("#f7f1f2");
  const rose = new THREE.Color("#e8a3ad");
  const bright = new THREE.Color("#b23a48");
  const wine = new THREE.Color("#722f37");
  const color = new THREE.Color();

  const shellCount = Math.floor(count * 0.74);

  for (let i = 0; i < count; i += 1) {
    let x: number;
    let y: number;
    let z: number;
    let radius: number;

    if (i < shellCount) {
      const t = i / Math.max(1, shellCount - 1);
      y = 1 - t * 2;
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * GOLDEN_ANGLE;
      x = Math.cos(theta) * ring;
      z = Math.sin(theta) * ring;
      radius = RADIUS * (0.985 + Math.random() * 0.03);
    } else {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const ring = Math.sqrt(Math.max(0, 1 - u * u));
      x = Math.cos(theta) * ring;
      y = u;
      z = Math.sin(theta) * ring;
      radius = RADIUS * Math.cbrt(Math.random()) * 0.98;
    }

    const index = i * 3;
    positions[index] = x * radius;
    positions[index + 1] = y * radius;
    positions[index + 2] = z * radius;

    const depth = radius / RADIUS;
    const random = Math.random();

    if (depth < 0.26) {
      color.copy(white).lerp(rose, random * 0.62);
    } else if (depth < 0.58) {
      color.copy(rose).lerp(bright, random * 0.85);
    } else {
      color.copy(bright).lerp(wine, 0.22 + random * 0.72);
    }

    if (Math.random() < 0.028) color.copy(white);

    colors[index] = color.r;
    colors[index + 1] = color.g;
    colors[index + 2] = color.b;

    sizes[i] =
      (0.52 + Math.random() * 0.62) * (depth < 0.42 ? 1.3 : 1) +
      (Math.random() < 0.02 ? 0.55 : 0);

    phases[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geometry.computeBoundingSphere();

  return geometry;
}

const particleVertex = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 transformed = position;
    float shimmer = sin(uTime * 0.85 + aPhase) * 0.5 + 0.5;
    transformed += normalize(position + 0.0001) * (shimmer - 0.5) * 0.014;

    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aSize * uScale * (1.0 + shimmer * 0.2) / max(0.001, -mvPosition.z);

    vColor = aColor;
    vAlpha = 0.58 + shimmer * 0.42;
  }
`;

const particleFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float distanceToCenter = length(coord);
    if (distanceToCenter > 0.5) discard;

    float core = smoothstep(0.5, 0.04, distanceToCenter);
    float halo = smoothstep(0.5, 0.15, distanceToCenter);
    vec3 color = vColor * (0.85 + core * 0.7);

    gl_FragColor = vec4(color, core * vAlpha * (0.75 + halo * 0.25));
  }
`;

function ParticleSphere({
  count,
  quality,
}: {
  count: number;
  quality: number;
}) {
  const { size, gl } = useThree();
  const geometry = useMemo(() => makeParticleGeometry(count), [count]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: 30 },
        },
        vertexShader: particleVertex,
        fragmentShader: particleFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    const ratio = quality === 2 ? 1 : quality === 1 ? 0.7 : 0.45;
    geometry.setDrawRange(0, Math.max(2400, Math.floor(count * ratio)));
  }, [count, geometry, quality]);

  useEffect(() => {
    const scale =
      Math.max(280, size.height) * 0.029 * Math.min(2, gl.getPixelRatio());
    material.uniforms.uScale.value = scale;
  }, [gl, material, size.height]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((_, delta) => {
    material.uniforms.uTime.value += Math.min(delta, 0.05);
  });

  return (
    <points geometry={geometry} material={material} frustumCulled={false} />
  );
}

function loopPoint(t: number) {
  const x = Math.sin(t);
  const y = Math.sin(t) * Math.cos(t) * 0.94 + 0.03;
  const z = Math.cos(t);
  return new THREE.Vector3(x, y, z)
    .normalize()
    .multiplyScalar(RADIUS * 1.005);
}

const loopCurve = Array.from({ length: 180 }, (_, index) =>
  loopPoint((index / 180) * Math.PI * 2),
);

const loopLabels = lifecycleNodes
  .filter((node) => !node.center)
  .map((node) => node.label);

const nodePositions = lifecycleNodes.map((node) => {
  if (node.center) {
    return new THREE.Vector3(0, 0.03, RADIUS * 1.012);
  }
  const position = loopLabels.indexOf(node.label);
  const t =
    (Math.max(0, position) / loopLabels.length) * Math.PI * 2 + Math.PI / 8;
  return loopPoint(t);
});

function useGlowTexture() {
  const texture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.18, "rgba(255,255,255,0.92)");
    gradient.addColorStop(0.45, "rgba(255,255,255,0.3)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const canvasTexture = new THREE.CanvasTexture(canvas);
    canvasTexture.colorSpace = THREE.SRGBColorSpace;
    canvasTexture.needsUpdate = true;
    return canvasTexture;
  }, []);

  useEffect(
    () => () => {
      texture?.dispose();
    },
    [texture],
  );

  return texture;
}

function NodeLabel({
  groupRef,
  portal,
  position,
  label,
  active,
}: {
  groupRef: RefObject<THREE.Group | null>;
  portal: RefObject<HTMLDivElement>;
  position: THREE.Vector3;
  label: string;
  active: boolean;
}) {
  const element = useRef<HTMLSpanElement>(null);
  const world = useMemo(() => new THREE.Vector3(), []);
  const labelWorld = useMemo(() => new THREE.Vector3(), []);
  const projected = useMemo(() => new THREE.Vector3(), []);
  const normal = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const quaternion = useMemo(() => new THREE.Quaternion(), []);
  const labelPosition = useMemo(
    () => position.clone().multiplyScalar(1.13),
    [position],
  );

  useFrame(({ camera, size }) => {
    const elementNode = element.current;
    const group = groupRef.current;
    if (!elementNode || !group) return;

    group.updateWorldMatrix(true, false);
    world.copy(position).applyMatrix4(group.matrixWorld);
    normal
      .copy(position)
      .normalize()
      .applyQuaternion(group.getWorldQuaternion(quaternion));
    direction.copy(camera.position).sub(world).normalize();
    const facing = normal.dot(direction);
    const opacity = THREE.MathUtils.clamp((facing - 0.03) * 3.4, 0, 1);

    // Keep labels inside the stage while the sphere rotates, otherwise nodes
    // on the near side project past the canvas and get clipped.
    labelWorld.copy(labelPosition).applyMatrix4(group.matrixWorld);
    projected.copy(labelWorld).project(camera);
    const clampX = THREE.MathUtils.clamp(projected.x, -0.74, 0.74);
    const clampY = THREE.MathUtils.clamp(projected.y, -0.78, 0.78);
    const dx = (projected.x - clampX) * size.width * 0.5;
    const dy = (projected.y - clampY) * size.height * 0.5;
    elementNode.style.translate = `${-dx}px ${dy}px`;

    elementNode.style.opacity = String(opacity * (active ? 1 : 0.9));
    elementNode.style.visibility = opacity > 0.02 ? "visible" : "hidden";
    elementNode.style.color = active ? "#f7f1f2" : "#d9c8ca";
    elementNode.style.textShadow = active
      ? "0 0 16px rgba(232,163,173,0.75), 0 1px 8px rgba(13,10,11,0.9)"
      : "0 1px 8px rgba(13,10,11,0.95)";
  });

  return (
    <Html
      center
      portal={portal}
      position={labelPosition}
      zIndexRange={[8, 0]}
      style={{ pointerEvents: "none" }}
      wrapperClass="pointer-events-none"
    >
      <span
        ref={element}
        className="whitespace-nowrap font-mono text-[9px] uppercase leading-none tracking-[0.17em] sm:text-[10px]"
      >
        {label}
      </span>
    </Html>
  );
}

function NodeMarker({
  position,
  active,
  index,
  glow,
  onHover,
  onLeave,
  onSelect,
}: {
  position: THREE.Vector3;
  active: boolean;
  index: number;
  glow: THREE.Texture | null;
  onHover: () => void;
  onLeave: () => void;
  onSelect: () => void;
}) {
  const glowRef = useRef<THREE.Sprite>(null);
  const geometry = useMemo(() => {
    const count = 84;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 0.035 + Math.pow(Math.random(), 1.8) * 0.19;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[i * 3 + 1] = Math.cos(phi) * radius;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
    }
    const cluster = new THREE.BufferGeometry();
    cluster.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return cluster;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    if (!glowRef.current) return;
    const pulse = 1 + Math.sin(clock.elapsedTime * 2 + index * 0.7) * 0.07;
    glowRef.current.scale.setScalar((active ? 0.4 : 0.25) * pulse);
  });

  return (
    <group position={position}>
      <points geometry={geometry}>
        <pointsMaterial
          color={active ? "#f7f1f2" : "#e8a3ad"}
          size={active ? 0.042 : 0.03}
          sizeAttenuation
          transparent
          opacity={active ? 1 : 0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>

      {glow ? (
        <sprite ref={glowRef}>
          <spriteMaterial
            map={glow}
            color={active ? "#f3edee" : "#b23a48"}
            transparent
            opacity={active ? 0.95 : 0.6}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      ) : null}

      <mesh
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover();
        }}
        onPointerOut={() => onLeave()}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <sphereGeometry args={[0.25, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function LifecyclePulse({ glow }: { glow: THREE.Texture | null }) {
  const sprite = useRef<THREE.Sprite>(null);
  const point = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    if (!sprite.current) return;
    const t = ((clock.elapsedTime * 0.075) % 1) * Math.PI * 2;
    point.copy(loopPoint(t));
    sprite.current.position.copy(point);
    const pulse = 0.32 + Math.sin(clock.elapsedTime * 3.2) * 0.035;
    sprite.current.scale.setScalar(pulse);
  });

  if (!glow) return null;

  return (
    <sprite ref={sprite}>
      <spriteMaterial
        map={glow}
        color="#e8a3ad"
        transparent
        opacity={0.92}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}

function SphereScene({
  controls,
  paused,
  activeIndex,
  quality,
  count,
  portal,
  onHover,
  onLeave,
  onSelect,
  onLowQuality,
}: {
  controls: RefObject<Controls>;
  paused: boolean;
  activeIndex: number | null;
  quality: number;
  count: number;
  portal: RefObject<HTMLDivElement>;
  onHover: (index: number) => void;
  onLeave: (index: number) => void;
  onSelect: (index: number) => void;
  onLowQuality: () => void;
}) {
  const group = useRef<THREE.Group>(null);
  const glow = useGlowTexture();
  const gl = useThree((state) => state.gl);

  useFrame((_, delta) => {
    const groupNode = group.current;
    const control = controls.current;
    if (!groupNode || !control) return;

    const step = Math.min(delta, 0.05);
    if (!control.dragging && !paused) control.rotY += step * 0.085;

    control.rotY += control.velY;
    control.velY *= Math.pow(0.9, step * 60);

    control.rotX = THREE.MathUtils.clamp(
      control.rotX + control.velX,
      -0.48,
      0.48,
    );
    control.velX *= Math.pow(0.9, step * 60);

    const targetX = control.rotX + control.py * 0.13;
    const targetY = control.rotY + control.px * 0.18;

    groupNode.rotation.x = THREE.MathUtils.damp(
      groupNode.rotation.x,
      targetX,
      6,
      step,
    );
    groupNode.rotation.y = THREE.MathUtils.damp(
      groupNode.rotation.y,
      targetY,
      6,
      step,
    );
  });

  return (
    <>
      <PerformanceMonitor
        onDecline={() => {
          onLowQuality();
          const next = Math.max(1, gl.getPixelRatio() - 0.25);
          gl.setPixelRatio(next);
        }}
      />

      <group ref={group}>
        <ParticleSphere count={count} quality={quality} />

        <Line
          points={loopCurve}
          color="#722f37"
          lineWidth={1}
          transparent
          opacity={0.5}
          depthWrite={false}
        />

        <LifecyclePulse glow={glow} />

        {lifecycleNodes.map((node, index) => (
          <NodeMarker
            key={node.label}
            index={index}
            position={nodePositions[index]}
            active={activeIndex === index}
            glow={glow}
            onHover={() => onHover(index)}
            onLeave={() => onLeave(index)}
            onSelect={() => onSelect(index)}
          />
        ))}

        {lifecycleNodes.map((node, index) => (
          <NodeLabel
            key={node.label}
            groupRef={group}
            portal={portal}
            position={nodePositions[index]}
            label={node.label}
            active={activeIndex === index}
          />
        ))}
      </group>

    </>
  );
}

export default function HeroSphere() {
  const reduce = useReducedMotion();
  const { tier, isMobile, maxDpr } = useDeviceProfile();
  const { ref, active: renderActive } = useRenderActive<HTMLDivElement>();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [quality, setQuality] = useState(2);
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const controls = useRef<Controls>(createControls());
  const labelsRef = useRef<HTMLDivElement>(null!);
  const activeIndex = pinned ?? hovered;

  useEffect(() => {
    setWebgl(supportsWebGL());
  }, []);

  const count = tier === "high" ? 20000 : tier === "mid" ? 10000 : 5500;
  const fallback = reduce === true || webgl === false;

  const clear = () => {
    setPinned(null);
    setHovered(null);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    control.dragging = true;
    control.moved = 0;
    control.lastX = event.clientX;
    control.lastY = event.clientY;
    control.velY = 0;
    control.velX = 0;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const control = controls.current;
    const rect = event.currentTarget.getBoundingClientRect();
    control.px = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    control.py = ((event.clientY - rect.top) / rect.height) * 2 - 1;

    if (!control.dragging) return;

    const dx = event.clientX - control.lastX;
    const dy = event.clientY - control.lastY;
    const touch = event.pointerType === "touch";

    if (!touch || Math.abs(dx) > Math.abs(dy)) {
      control.rotY += dx * (touch ? 0.0075 : 0.0055);
      control.velY = THREE.MathUtils.clamp(dx * 0.0014, -0.045, 0.045);
      control.moved += Math.abs(dx);
    }

    if (!touch) {
      control.rotX = THREE.MathUtils.clamp(
        control.rotX + dy * 0.0035,
        -0.48,
        0.48,
      );
      control.velX = THREE.MathUtils.clamp(dy * 0.0009, -0.012, 0.012);
      control.moved += Math.abs(dy);
    }

    control.lastX = event.clientX;
    control.lastY = event.clientY;
  };

  const endDrag = () => {
    controls.current.dragging = false;
  };

  const handleLeave = () => {
    const control = controls.current;
    control.dragging = false;
    control.px = 0;
    control.py = 0;
  };

  const selected = activeIndex !== null ? lifecycleNodes[activeIndex] : null;

  return (
    <div className="w-full">
      <div
        ref={ref}
        className="relative mx-auto aspect-square w-[78vw] max-w-[430px] select-none sm:w-[56vw] lg:w-full lg:max-w-none"
        style={{ touchAction: "pan-y" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={handleLeave}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6%] rounded-full bg-[radial-gradient(circle,rgba(114,47,55,0.3)_0%,rgba(114,47,55,0.08)_46%,transparent_68%)] blur-2xl"
        />

        <div
          ref={labelsRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        />

        {webgl === null ? (
          <div className="sphere-skeleton absolute inset-[9%] rounded-full" />
        ) : fallback ? (
          <img
            src="/hero-fallback.svg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-contain p-2"
            draggable={false}
          />
        ) : (
          <Canvas
            className="!absolute inset-0 z-0"
            style={{ touchAction: "pan-y" }}
            dpr={[1, maxDpr]}
            camera={{ position: [0, 0, 6.4], fov: 45, near: 0.1, far: 30 }}
            gl={{
              antialias: false,
              alpha: true,
              powerPreference: "high-performance",
            }}
            frameloop={renderActive ? "always" : "never"}
            onCreated={({ gl }) => {
              gl.domElement.setAttribute("aria-hidden", "true");
              gl.domElement.style.touchAction = "pan-y";
            }}
            onPointerMissed={() => {
              if (controls.current.moved < 8) clear();
            }}
          >
            <SphereScene
              controls={controls}
              paused={activeIndex !== null}
              activeIndex={activeIndex}
              quality={quality}
              count={count}
              portal={labelsRef}
              onHover={setHovered}
              onLeave={(index) =>
                setHovered((current) => (current === index ? null : current))
              }
              onSelect={(index) =>
                setPinned((current) => (current === index ? null : index))
              }
              onLowQuality={() =>
                setQuality((current) => Math.max(0, current - 1))
              }
            />
          </Canvas>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-1 sm:px-2">
          <span className="mono-label text-[9px] text-muted/70">
            FIG. 01 — DEVSECOPS LOOP
          </span>
          <span className="mono-label hidden text-[9px] text-muted/70 sm:block">
            {isMobile ? "TOUCH TO INSPECT" : "HOVER A NODE"}
          </span>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-1 z-20 flex justify-center">
          <span className="mono-label text-[9px] text-muted/60">
            DRAG TO ROTATE
          </span>
        </div>
      </div>

      <div className="mt-1 border-y border-line px-1 py-2.5">
        <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2">
          {lifecycleNodes.map((node, index) => (
            <div key={node.label} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPinned(pinned === index ? null : index)}
                aria-pressed={pinned === index}
                className={`font-mono text-[9px] uppercase tracking-[0.14em] transition-colors ${
                  activeIndex === index
                    ? "text-rose"
                    : "text-muted hover:text-paper"
                }`}
              >
                {node.label}
              </button>
              {index < lifecycleNodes.length - 1 ? (
                <span className="font-mono text-[9px] text-wine-bright/70">
                  →
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div
        aria-live="polite"
        className="node-card mt-3 p-4 sm:p-5"
      >
        <div className="grid">
          <div className="col-start-1 row-start-1">
            <AnimatePresence mode="wait" initial={false}>
              {selected ? (
                <motion.div
                  key={`stage-${activeIndex}`}
                  className="flex flex-col gap-3"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          duration: 0.28,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="mono-label text-[9px] text-rose">
                        {String(activeIndex! + 1).padStart(2, "0")} /{" "}
                        {selected.center ? "SHIFT-LEFT" : "STAGE"}
                      </p>
                      <h3 className="mt-1.5 font-mono text-sm uppercase tracking-[0.14em] text-paper">
                        {selected.label}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={clear}
                      aria-label="Clear selected stage"
                      className="flex h-7 w-7 shrink-0 items-center justify-center border border-line text-muted transition-colors hover:border-wine-bright hover:text-paper"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {selected.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.tools.map((tool) => (
                      <span key={tool} className="tag">
                        {tool}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  className="flex flex-col justify-center gap-2"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          duration: 0.28,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  <p className="mono-label text-[9px] text-rose">
                    09 STAGES — ONE CONTINUOUS LOOP
                  </p>
                  <p className="text-xs leading-relaxed text-muted">
                    Hover, tap or select a stage to see the tools I use. SECURE sits
                    in the middle of the loop because it belongs in every stage.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Invisible sizers: keep box height stable across idle + all stages. */}
          <div
            className="invisible pointer-events-none col-start-1 row-start-1 flex flex-col justify-center gap-2"
            aria-hidden="true"
            inert
          >
            <p className="mono-label text-[9px] text-rose">
              09 STAGES — ONE CONTINUOUS LOOP
            </p>
            <p className="text-xs leading-relaxed text-muted">
              Hover, tap or select a stage to see the tools I use. SECURE sits
              in the middle of the loop because it belongs in every stage.
            </p>
          </div>
          {lifecycleNodes.map((node, index) => (
            <div
              key={`sizer-${node.label}`}
              className="invisible pointer-events-none col-start-1 row-start-1 flex flex-col gap-3"
              aria-hidden="true"
              inert
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mono-label text-[9px] text-rose">
                    {String(index + 1).padStart(2, "0")} /{" "}
                    {node.center ? "SHIFT-LEFT" : "STAGE"}
                  </p>
                  <h3 className="mt-1.5 font-mono text-sm uppercase tracking-[0.14em] text-paper">
                    {node.label}
                  </h3>
                </div>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-line">
                  <CloseIcon className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted">{node.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {node.tools.map((tool) => (
                  <span key={tool} className="tag">
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
