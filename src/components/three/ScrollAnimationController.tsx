import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { QualityTier } from './types';

function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const grad = ctx.createRadialGradient(cx, cx, size * 0.05, cx, cx, size * 0.48);
    grad.addColorStop(0, 'rgba(34, 24, 14, 0.34)');
    grad.addColorStop(0.42, 'rgba(42, 30, 18, 0.16)');
    grad.addColorStop(0.76, 'rgba(42, 30, 18, 0.04)');
    grad.addColorStop(1, 'rgba(42, 30, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface KeyframePose {
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  bg: string;
  keyColor: string;
  keyIntensity: number;
  ambientIntensity: number;
  rimIntensity: number;
}

/**
 * 16:9 Commercial Safe-Zone Camera Keyframes:
 * Keeps all primary 3D subjects inside x_screen ≈ 36%..95% & y_screen ≈ 14%..88%
 * so left editorial copy never overlaps subjects and neither pouch nor milk pitcher is cropped.
 */
const DESKTOP_KEYS: KeyframePose[] = [
  // Beat 1 (0.0s–3.0s) — Studio Product Reveal (entire sculpted marble & gold pedestal comfortably framed)
  { p: 0.000, pos: [-0.08, 0.28, 4.95], look: [0.16, -0.10, 0.0], fov: 36, bg: '#e6dbc6', keyColor: '#fff6e4', keyIntensity: 1.06, ambientIntensity: 0.28, rimIntensity: 0.90 },
  { p: 0.115, pos: [0.06, 0.26, 4.45], look: [0.18, -0.10, 0.0], fov: 35, bg: '#e6dbc6', keyColor: '#fff5e0', keyIntensity: 1.08, ambientIntensity: 0.28, rimIntensity: 0.92 },
  // Beat 2 (3.0s–5.2s) — Into The Kitchen
  { p: 0.200, pos: [0.22, 0.58, 4.75], look: [0.28, -0.14, -0.05], fov: 39, bg: '#e2d2b7', keyColor: '#ffe8c2', keyIntensity: 1.10, ambientIntensity: 0.28, rimIntensity: 0.78 },
  // Beat 3 (5.2s–8.2s) — Packet Open (Hero close-up on upright foreground pouch tear-strip peel with ample top & bottom headroom)
  { p: 0.255, pos: [-0.04, 0.34, 4.62], look: [0.22, 0.08, 0.65], fov: 36, bg: '#e3d3b8', keyColor: '#fff1d6', keyIntensity: 1.12, ambientIntensity: 0.28, rimIntensity: 0.88 },
  { p: 0.315, pos: [-0.14, 0.56, 4.86], look: [0.14, 0.04, 0.12], fov: 38, bg: '#e3d3b8', keyColor: '#ffe7be', keyIntensity: 1.12, ambientIntensity: 0.28, rimIntensity: 0.84 },
  // Beat 4 (8.2s–13.0s) — Powder & Milk Pour (Wider/higher frame so tilted pouch & milk pitcher never clip!)
  { p: 0.408, pos: [-0.18, 0.74, 4.95], look: [0.18, 0.02, 0.0], fov: 39, bg: '#e3d3b8', keyColor: '#ffe5b8', keyIntensity: 1.12, ambientIntensity: 0.28, rimIntensity: 0.82 },
  { p: 0.500, pos: [-0.12, 0.72, 4.72], look: [0.22, -0.02, 0.0], fov: 38, bg: '#e1d0b2', keyColor: '#ffe3b5', keyIntensity: 1.12, ambientIntensity: 0.28, rimIntensity: 0.82 },
  // Beat 5 (13.0s–17.2s) — Gentle Steam, Ladle Stir & Set
  { p: 0.585, pos: [-0.26, 0.68, 3.35], look: [0.22, -0.26, 0.0], fov: 36, bg: '#ddcaa7', keyColor: '#ffd9a3', keyIntensity: 1.16, ambientIntensity: 0.26, rimIntensity: 0.88 },
  { p: 0.662, pos: [-0.22, 0.72, 3.25], look: [0.24, -0.28, 0.0], fov: 35, bg: '#ddcaa7', keyColor: '#ffd79e', keyIntensity: 1.16, ambientIntensity: 0.26, rimIntensity: 0.88 },
  // Beat 6 (17.2s–20.6s) — Serving & Plating (Cutting board & platter framed in right safe zone)
  { p: 0.792, pos: [0.06, 0.56, 3.72], look: [0.34, -0.52, 0.06], fov: 35, bg: '#e1d1b3', keyColor: '#ffe6be', keyIntensity: 1.16, ambientIntensity: 0.28, rimIntensity: 0.90 },
  // Beat 7 (20.6s–23.6s) — Shared Happiness (Warm glowing brass diya family dining table)
  { p: 0.880, pos: [-0.12, 1.06, 4.05], look: [0.22, -0.52, 0.12], fov: 42, bg: '#322116', keyColor: '#ffd699', keyIntensity: 1.15, ambientIntensity: 0.28, rimIntensity: 0.82 },
  // Beat 8 (23.6s–26.0s) — Finale Paired Reveal (full marble & gold pedestal comfortably in frame)
  { p: 1.000, pos: [-0.10, 0.28, 5.15], look: [0.26, -0.14, 0.08], fov: 35, bg: '#e6dbc6', keyColor: '#fff5e0', keyIntensity: 1.08, ambientIntensity: 0.28, rimIntensity: 0.88 },
];

const MOBILE_KEYS: KeyframePose[] = [
  { p: 0.000, pos: [0.0, 0.64, 5.85], look: [0.0, 0.36, 0.0], fov: 41, bg: '#e6dbc6', keyColor: '#fff6e4', keyIntensity: 1.04, ambientIntensity: 0.26, rimIntensity: 0.85 },
  { p: 0.115, pos: [0.04, 0.58, 5.20], look: [0.0, 0.34, 0.0], fov: 40, bg: '#e6dbc6', keyColor: '#fff5e0', keyIntensity: 1.06, ambientIntensity: 0.26, rimIntensity: 0.88 },
  { p: 0.200, pos: [0.42, 0.92, 5.55], look: [0.36, 0.26, -0.05], fov: 43, bg: '#e2d2b7', keyColor: '#ffe8c2', keyIntensity: 1.08, ambientIntensity: 0.26, rimIntensity: 0.76 },
  { p: 0.255, pos: [0.24, 0.72, 5.15], look: [0.42, 0.28, 0.55], fov: 40, bg: '#e3d3b8', keyColor: '#fff1d6', keyIntensity: 1.10, ambientIntensity: 0.26, rimIntensity: 0.84 },
  { p: 0.315, pos: [0.10, 0.86, 5.45], look: [0.24, 0.28, 0.12], fov: 42, bg: '#e3d3b8', keyColor: '#ffe7be', keyIntensity: 1.10, ambientIntensity: 0.26, rimIntensity: 0.80 },
  { p: 0.408, pos: [0.16, 1.02, 5.75], look: [0.28, 0.22, 0.0], fov: 44, bg: '#e3d3b8', keyColor: '#ffe5b8', keyIntensity: 1.10, ambientIntensity: 0.26, rimIntensity: 0.78 },
  { p: 0.500, pos: [0.18, 1.00, 5.55], look: [0.34, 0.16, 0.0], fov: 43, bg: '#e1d0b2', keyColor: '#ffe3b5', keyIntensity: 1.10, ambientIntensity: 0.26, rimIntensity: 0.78 },
  { p: 0.585, pos: [0.0, 0.88, 3.85], look: [0.34, -0.08, 0.0], fov: 40, bg: '#ddcaa7', keyColor: '#ffd9a3', keyIntensity: 1.14, ambientIntensity: 0.25, rimIntensity: 0.84 },
  { p: 0.662, pos: [0.06, 0.90, 3.75], look: [0.36, -0.10, 0.0], fov: 39, bg: '#ddcaa7', keyColor: '#ffd79e', keyIntensity: 1.14, ambientIntensity: 0.25, rimIntensity: 0.84 },
  { p: 0.792, pos: [0.32, 0.86, 4.15], look: [0.46, -0.26, 0.05], fov: 39, bg: '#e1d1b3', keyColor: '#ffe6be', keyIntensity: 1.14, ambientIntensity: 0.26, rimIntensity: 0.86 },
  { p: 0.880, pos: [0.0, 1.28, 4.75], look: [0.18, -0.22, 0.12], fov: 46, bg: '#322116', keyColor: '#ffd699', keyIntensity: 1.12, ambientIntensity: 0.26, rimIntensity: 0.78 },
  { p: 1.000, pos: [0.0, 0.64, 5.75], look: [0.04, 0.28, 0.10], fov: 41, bg: '#e6dbc6', keyColor: '#fff5e0', keyIntensity: 1.06, ambientIntensity: 0.26, rimIntensity: 0.84 },
];

function sampleKeyframes(keys: KeyframePose[], p: number) {
  const clamped = Math.max(0, Math.min(1, p));
  let idx = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (clamped >= keys[i].p) idx = i;
  }
  const a = keys[idx];
  const b = keys[Math.min(idx + 1, keys.length - 1)];
  const span = Math.max(0.0001, b.p - a.p);
  const rawT = Math.max(0, Math.min(1, (clamped - a.p) / span));
  const t = rawT * rawT * (3 - 2 * rawT);

  return { a, b, t };
}

function buildCycloramaGeometry(width = 28): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const curveSteps = 22;
  pts.push(new THREE.Vector2(7.0, -0.825));
  pts.push(new THREE.Vector2(-0.85, -0.825));
  const R = 3.8;
  for (let i = 1; i <= curveSteps; i++) {
    const ang = (i / curveSteps) * (Math.PI * 0.5);
    const z = -0.85 - Math.sin(ang) * R;
    const y = -0.825 + (1 - Math.cos(ang)) * R;
    pts.push(new THREE.Vector2(z, y));
  }
  pts.push(new THREE.Vector2(-0.85 - R, 7.2));

  const positions: number[] = [];
  const indices: number[] = [];
  const halfW = width * 0.5;

  for (let i = 0; i < pts.length; i++) {
    const z = pts[i].x;
    const y = pts[i].y;
    positions.push(-halfW, y, z, halfW, y, z);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d, a, d, c);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

interface ScrollAnimationControllerProps {
  onStepProgress: (delta: number, invalidate: () => void) => number;
  quality: QualityTier;
}

export const ScrollAnimationController: React.FC<ScrollAnimationControllerProps> = ({
  onStepProgress,
  quality,
}) => {
  const isMobile = quality === 'mobile';

  const bgColorRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);
  const studioStageRef = useRef<THREE.Group>(null);
  const plinthRef = useRef<THREE.Group>(null);
  const dustRef = useRef<THREE.Points>(null);

  const tmpPosA = useMemo(() => new THREE.Vector3(), []);
  const tmpPosB = useMemo(() => new THREE.Vector3(), []);
  const tmpLookA = useMemo(() => new THREE.Vector3(), []);
  const tmpLookB = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const colA = useMemo(() => new THREE.Color(), []);
  const colB = useMemo(() => new THREE.Color(), []);

  const cycloramaGeom = useMemo(() => buildCycloramaGeometry(28), []);
  // Solid sculpted two-tier warm sandstone/marble plinth with brushed-gold collar (no floating wireframe hoop!)
  const plinthBaseGeom = useMemo(() => new THREE.CylinderGeometry(1.14, 1.24, 0.14, 48), []);
  const plinthTopGeom = useMemo(() => new THREE.CylinderGeometry(1.06, 1.12, 0.045, 48), []);
  const plinthRimGeom = useMemo(() => new THREE.TorusGeometry(1.09, 0.014, 10, 48), []);
  const contactShadowTex = useMemo(() => createSoftContactShadowTexture(), []);

  const dustGeom = useMemo(() => {
    const count = isMobile ? 8 : 20;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * (1.0 + (i % 3) * 0.65) + 0.5;
      pos[i * 3 + 1] = ((i % 4) - 1.5) * 0.55;
      pos[i * 3 + 2] = Math.sin(a) * 1.0;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, [isMobile]);

  useEffect(() => {
    return () => {
      cycloramaGeom.dispose();
      plinthBaseGeom.dispose();
      plinthTopGeom.dispose();
      plinthRimGeom.dispose();
      contactShadowTex.dispose();
      dustGeom.dispose();
    };
  }, [cycloramaGeom, plinthBaseGeom, plinthTopGeom, plinthRimGeom, contactShadowTex, dustGeom]);

  useFrame((state, delta) => {
    const nextP = onStepProgress(delta, state.invalidate);
    const keys = isMobile ? MOBILE_KEYS : DESKTOP_KEYS;
    const { a, b, t } = sampleKeyframes(keys, nextP);

    const cam = state.camera as THREE.PerspectiveCamera;
    tmpPosA.set(...a.pos);
    tmpPosB.set(...b.pos);
    cam.position.lerpVectors(tmpPosA, tmpPosB, t);

    tmpLookA.set(...a.look);
    tmpLookB.set(...b.look);
    lookTarget.lerpVectors(tmpLookA, tmpLookB, t);
    cam.lookAt(lookTarget);

    const nextFov = THREE.MathUtils.lerp(a.fov, b.fov, t);
    if (Math.abs(cam.fov - nextFov) > 0.01) {
      cam.fov = nextFov;
      cam.updateProjectionMatrix();
    }

    colA.set(a.bg);
    colB.set(b.bg);
    if (bgColorRef.current) {
      bgColorRef.current.lerpColors(colA, colB, t);
    }
    if (fogRef.current) {
      fogRef.current.color.lerpColors(colA, colB, t);
    }

    if (keyLightRef.current) {
      colA.set(a.keyColor);
      colB.set(b.keyColor);
      keyLightRef.current.color.lerpColors(colA, colB, t);
      keyLightRef.current.intensity = THREE.MathUtils.lerp(a.keyIntensity, b.keyIntensity, t);
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(
        a.ambientIntensity,
        b.ambientIntensity,
        t
      );
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = THREE.MathUtils.lerp(a.rimIntensity, b.rimIntensity, t);
    }

    const showHero = nextP < 0.135;
    const showFinale = nextP > 0.895;
    const inStudio = showHero || showFinale;

    if (studioStageRef.current) {
      studioStageRef.current.visible = inStudio;
    }
    if (dustRef.current) {
      dustRef.current.visible = inStudio;
    }

    if (plinthRef.current) {
      plinthRef.current.visible = inStudio;
      if (showHero) {
        const px = isMobile ? 0.0 : 0.62;
        plinthRef.current.position.set(px, -0.84, 0.0);
        plinthRef.current.scale.set(0.86, 1.0, 0.86);
      } else if (showFinale) {
        const px = isMobile ? 0.0 : 0.74;
        plinthRef.current.position.set(px, -0.84, 0.08);
        plinthRef.current.scale.set(isMobile ? 1.12 : 1.48, 1.0, 1.02);
      }
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={['#e6dbc6']} />
      <fog ref={fogRef} attach="fog" args={['#e6dbc6', 9.0, 24]} />

      <hemisphereLight args={['#f5ebd7', '#bfa882', 0.22]} />
      <ambientLight ref={ambientLightRef} intensity={0.28} color="#fff7e8" />
      <directionalLight
        ref={keyLightRef}
        position={[3.6, 5.2, 4.4]}
        intensity={1.06}
        color="#fff6e4"
        castShadow
        shadow-mapSize={[isMobile ? 512 : 768, isMobile ? 512 : 768]}
        shadow-radius={2.5}
        shadow-bias={-0.0003}
      >
        <orthographicCamera attach="shadow-camera" args={[-3.5, 3.5, 3.5, -3.5, 0.5, 14]} />
      </directionalLight>

      <directionalLight position={[-4.0, 2.2, 3.2]} intensity={0.26} color="#f5ebd7" />
      <pointLight ref={rimLightRef} position={[-3.2, 2.6, -1.8]} intensity={0.90} color="#d4a95a" />

      <points ref={dustRef} geometry={dustGeom} frustumCulled={false}>
        <pointsMaterial color="#b88b43" size={0.036} sizeAttenuation transparent opacity={0.26} depthWrite={false} />
      </points>

      <group ref={studioStageRef}>
        <mesh geometry={cycloramaGeom} receiveShadow>
          <meshStandardMaterial color="#e4d8c3" roughness={0.96} metalness={0.0} />
        </mesh>
      </group>

      {/* Solid sculpted warm stone & champagne-gold pedestal */}
      <group ref={plinthRef} position={[0.62, -0.84, 0]}>
        <mesh position={[0, -0.04, 0]} geometry={plinthBaseGeom} castShadow receiveShadow>
          <meshStandardMaterial color="#cbb999" roughness={0.68} metalness={0.04} />
        </mesh>
        <mesh position={[0, 0.05, 0]} geometry={plinthTopGeom} castShadow receiveShadow>
          <meshPhysicalMaterial color="#ece1cc" roughness={0.38} metalness={0.02} clearcoat={0.22} />
        </mesh>
        <mesh position={[0, 0.042, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={plinthRimGeom}>
          <meshStandardMaterial color="#b88b43" metalness={0.86} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.65, 1.35]} />
          <meshBasicMaterial map={contactShadowTex} transparent opacity={0.84} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
};
