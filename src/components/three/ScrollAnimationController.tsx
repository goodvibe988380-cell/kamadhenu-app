import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, PerspectiveCamera, Sparkles } from '@react-three/drei';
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
    const grad = ctx.createRadialGradient(cx, cx, size * 0.06, cx, cx, size * 0.48);
    grad.addColorStop(0, 'rgba(34, 24, 14, 0.34)');
    grad.addColorStop(0.45, 'rgba(42, 30, 18, 0.16)');
    grad.addColorStop(0.78, 'rgba(42, 30, 18, 0.04)');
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

const DESKTOP_KEYS: KeyframePose[] = [
  // Scene 01 — Studio Product Reveal (balanced contrast preserving vibrant green & metallic silver foil)
  { p: 0.00, pos: [0.06, 0.24, 4.65], look: [0.08, -0.02, 0.0], fov: 36, bg: '#f4ece0', keyColor: '#fffaf0', keyIntensity: 1.92, ambientIntensity: 0.56, rimIntensity: 1.75 },
  { p: 0.14, pos: [0.22, 0.20, 3.85], look: [0.14, -0.02, 0.0], fov: 35, bg: '#f4ece0', keyColor: '#fff9ed', keyIntensity: 1.98, ambientIntensity: 0.58, rimIntensity: 1.85 },
  // Scene 02 — Transition to Kitchen (pouch rests cleanly beside kadai on counter)
  { p: 0.28, pos: [0.68, 0.64, 4.45], look: [0.42, -0.16, -0.05], fov: 39, bg: '#f2e4ca', keyColor: '#ffecc6', keyIntensity: 2.02, ambientIntensity: 0.54, rimIntensity: 1.3 },
  // Scene 03 — Ingredient Addition (Powder + Milk)
  { p: 0.45, pos: [0.12, 0.60, 4.15], look: [0.20, -0.08, 0.0], fov: 40, bg: '#f3e5ca', keyColor: '#ffe7bd', keyIntensity: 2.05, ambientIntensity: 0.56, rimIntensity: 1.4 },
  // Scene 04 — Cooking Transformation (Macro heat & steam)
  { p: 0.62, pos: [-0.36, 0.68, 2.78], look: [0.30, -0.36, 0.0], fov: 35, bg: '#ebd9ba', keyColor: '#ffdba2', keyIntensity: 2.15, ambientIntensity: 0.52, rimIntensity: 1.65 },
  // Scene 05 — Serving the Junnu (Food commercial macro)
  { p: 0.77, pos: [0.46, 0.46, 2.95], look: [0.46, -0.56, 0.02], fov: 34, bg: '#efe2c7', keyColor: '#ffebc5', keyIntensity: 2.18, ambientIntensity: 0.58, rimIntensity: 1.75 },
  // Scene 06 — The Taste Moment (Warm family table clearing right rail)
  { p: 0.90, pos: [-0.14, 1.04, 3.82], look: [0.32, -0.56, 0.14], fov: 43, bg: '#2a1d14', keyColor: '#ffd599', keyIntensity: 1.75, ambientIntensity: 0.48, rimIntensity: 1.2 },
  // Scene 07 — Final Product Reveal (Paired pouch & platter clear of headline and rail)
  { p: 1.00, pos: [0.06, 0.24, 4.72], look: [0.28, -0.06, 0.08], fov: 35, bg: '#f4ece0', keyColor: '#fff9ed', keyIntensity: 1.98, ambientIntensity: 0.58, rimIntensity: 1.85 },
];

const MOBILE_KEYS: KeyframePose[] = [
  { p: 0.00, pos: [0.0, 0.62, 5.75], look: [0.0, 0.42, 0.0], fov: 41, bg: '#f4ece0', keyColor: '#fffaf0', keyIntensity: 1.92, ambientIntensity: 0.56, rimIntensity: 1.65 },
  { p: 0.14, pos: [0.05, 0.56, 5.10], look: [0.0, 0.40, 0.0], fov: 40, bg: '#f4ece0', keyColor: '#fff9ed', keyIntensity: 1.98, ambientIntensity: 0.58, rimIntensity: 1.7 },
  { p: 0.28, pos: [0.38, 0.92, 5.45], look: [0.32, 0.34, 0.0], fov: 43, bg: '#f2e4ca', keyColor: '#ffecc6', keyIntensity: 2.0, ambientIntensity: 0.55, rimIntensity: 1.25 },
  { p: 0.45, pos: [0.10, 1.02, 5.55], look: [0.18, 0.24, 0.0], fov: 44, bg: '#f3e5ca', keyColor: '#ffe7bd', keyIntensity: 2.05, ambientIntensity: 0.55, rimIntensity: 1.3 },
  { p: 0.62, pos: [-0.12, 0.82, 3.45], look: [0.28, -0.04, 0.0], fov: 39, bg: '#ebd9ba', keyColor: '#ffdba2', keyIntensity: 2.15, ambientIntensity: 0.52, rimIntensity: 1.55 },
  { p: 0.77, pos: [0.42, 0.82, 3.65], look: [0.55, -0.25, 0.05], fov: 38, bg: '#efe2c7', keyColor: '#ffebc5', keyIntensity: 2.18, ambientIntensity: 0.58, rimIntensity: 1.65 },
  { p: 0.90, pos: [0.0, 1.28, 4.65], look: [0.18, -0.18, 0.12], fov: 46, bg: '#2a1d14', keyColor: '#ffd599', keyIntensity: 1.75, ambientIntensity: 0.48, rimIntensity: 1.15 },
  { p: 1.00, pos: [0.0, 0.62, 5.55], look: [0.02, 0.36, 0.12], fov: 40, bg: '#f4ece0', keyColor: '#fff9ed', keyIntensity: 1.98, ambientIntensity: 0.58, rimIntensity: 1.7 },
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

/**
 * Builds a seamless curved photography studio cyclorama sweep (infinity curve)
 * so studio shots never exhibit harsh grey horizontal floor seams.
 */
function buildCycloramaGeometry(width = 22): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const curveSteps = 28;
  // Horizontal floor sweep z = +7 -> z = -0.85 so transition up the infinity curve is completely soft
  pts.push(new THREE.Vector2(7.0, -0.825));
  pts.push(new THREE.Vector2(-0.85, -0.825));
  // Smooth quarter-circle radius curve up wall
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
  onStepProgress: (delta: number) => number;
  quality: QualityTier;
}

export const ScrollAnimationController: React.FC<ScrollAnimationControllerProps> = ({
  onStepProgress,
  quality,
}) => {
  const isMobile = quality === 'mobile';

  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const bgColorRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);
  const studioStageRef = useRef<THREE.Group>(null);
  const plinthRef = useRef<THREE.Group>(null);

  const tmpPosA = useMemo(() => new THREE.Vector3(), []);
  const tmpPosB = useMemo(() => new THREE.Vector3(), []);
  const tmpLookA = useMemo(() => new THREE.Vector3(), []);
  const tmpLookB = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const colA = useMemo(() => new THREE.Color(), []);
  const colB = useMemo(() => new THREE.Color(), []);

  const cycloramaGeom = useMemo(() => buildCycloramaGeometry(28), []);
  const plinthGeom = useMemo(() => new THREE.CylinderGeometry(1.18, 1.24, 0.06, 56), []);
  const plinthRimGeom = useMemo(() => new THREE.TorusGeometry(1.19, 0.01, 10, 56), []);
  const contactShadowTex = useMemo(() => createSoftContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      cycloramaGeom.dispose();
      plinthGeom.dispose();
      plinthRimGeom.dispose();
      contactShadowTex.dispose();
    };
  }, [cycloramaGeom, plinthGeom, plinthRimGeom, contactShadowTex]);

  useFrame((_, delta) => {
    const nextP = onStepProgress(delta);
    const keys = isMobile ? MOBILE_KEYS : DESKTOP_KEYS;
    const { a, b, t } = sampleKeyframes(keys, nextP);

    if (cameraRef.current) {
      tmpPosA.set(...a.pos);
      tmpPosB.set(...b.pos);
      cameraRef.current.position.lerpVectors(tmpPosA, tmpPosB, t);

      tmpLookA.set(...a.look);
      tmpLookB.set(...b.look);
      lookTarget.lerpVectors(tmpLookA, tmpLookB, t);
      cameraRef.current.lookAt(lookTarget);

      const nextFov = THREE.MathUtils.lerp(a.fov, b.fov, t);
      if (Math.abs(cameraRef.current.fov - nextFov) > 0.01) {
        cameraRef.current.fov = nextFov;
        cameraRef.current.updateProjectionMatrix();
      }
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

    const showHero = nextP < 0.16;
    const showFinale = nextP > 0.86;
    const inStudio = showHero || showFinale;

    if (studioStageRef.current) {
      studioStageRef.current.visible = inStudio;
    }

    if (plinthRef.current) {
      plinthRef.current.visible = inStudio;
      if (showHero) {
        const px = isMobile ? 0.0 : 0.44;
        plinthRef.current.position.set(px, -0.825, 0.0);
        plinthRef.current.scale.set(0.92, 1.0, 0.92);
      } else if (showFinale) {
        const px = isMobile ? 0.0 : 0.62;
        plinthRef.current.position.set(px, -0.825, 0.08);
        plinthRef.current.scale.set(isMobile ? 1.12 : 1.56, 1.0, 1.04);
      }
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={['#f4ece0']} />
      <fog ref={fogRef} attach="fog" args={['#f4ece0', 8.5, 22]} />
      <PerspectiveCamera
        ref={cameraRef}
        makeDefault
        position={isMobile ? [0, 0.62, 5.75] : [0.06, 0.24, 4.65]}
        fov={isMobile ? 41 : 36}
        near={0.1}
        far={40}
      />

      {/* Three-Point Commercial Studio Lighting + Controlled Sky/Ground Bounce */}
      <hemisphereLight args={['#fffdf7', '#ead8bc', 0.44]} />
      <ambientLight ref={ambientLightRef} intensity={0.56} color="#fff9ef" />
      <directionalLight
        ref={keyLightRef}
        position={[3.6, 5.2, 4.4]}
        intensity={1.92}
        color="#fffaf0"
        castShadow
        shadow-mapSize={[isMobile ? 512 : 1024, isMobile ? 512 : 1024]}
        shadow-radius={3.5}
        shadow-bias={-0.00025}
      >
        <orthographicCamera attach="shadow-camera" args={[-4.5, 4.5, 4.5, -4.5, 0.5, 14]} />
      </directionalLight>

      {/* Controlled left fill light */}
      <directionalLight position={[-4.0, 2.2, 3.2]} intensity={0.62} color="#fffaf2" />

      {/* Warm gold back-left rim light separating pouch foil contour sharply */}
      <pointLight ref={rimLightRef} position={[-3.2, 2.6, -1.8]} intensity={1.75} color="#f1cf88" />

      <Sparkles
        count={isMobile ? 14 : 28}
        scale={[6.5, 3.8, 4.0]}
        size={isMobile ? 1.1 : 1.3}
        speed={0.12}
        opacity={0.2}
        color="#e6c37d"
      />

      {/* Infinite Warm Ivory Cyclorama Backdrop Sweep for Scene 01 & Scene 07 (zero rectangular box artifact) */}
      <group ref={studioStageRef}>
        <mesh geometry={cycloramaGeom} receiveShadow>
          <meshStandardMaterial color="#f5efe2" roughness={0.95} metalness={0.0} />
        </mesh>
      </group>

      {/* Subtle Ivory Display Plinth with Champagne Gold Trim & Soft Radial Contact AO */}
      <group ref={plinthRef} position={[0.44, -0.825, 0]}>
        <mesh geometry={plinthGeom} receiveShadow>
          <meshStandardMaterial color="#f1e8d7" roughness={0.72} metalness={0.02} />
        </mesh>
        <mesh position={[0, 0.031, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={plinthRimGeom}>
          <meshStandardMaterial color="#c49a51" metalness={0.85} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.65, 1.35]} />
          <meshBasicMaterial map={contactShadowTex} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      </group>

      {/* Brushed Metallic Foil Studio Reflection Dome (balanced cool pearl sky + bright softbox strips) */}
      <Environment resolution={isMobile ? 128 : 256} frames={1}>
        <color attach="background" args={['#b2bac4']} />
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#fffcf5"
          scale={[7, 4.5, 1]}
          position={[3.8, 4.2, 4.8]}
          rotation={[Math.PI / 3.4, Math.PI / 5, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ffffff"
          scale={[5, 4.5, 1]}
          position={[-4.5, 2.2, 4.2]}
          rotation={[0, -Math.PI / 4, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color="#f7dcb0"
          scale={[3.5, 5.5, 1]}
          position={[-5, 2.5, -2.5]}
          rotation={[0, Math.PI / 2.2, 0]}
        />
        <Lightformer
          form="circle"
          intensity={1.8}
          color="#ffffff"
          scale={3.6}
          position={[0, 5.5, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color="#e8dcc6"
          scale={[10, 6, 1]}
          position={[0, -3.5, 2]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
};
