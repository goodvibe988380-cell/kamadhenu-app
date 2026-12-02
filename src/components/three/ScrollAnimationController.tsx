import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, PerspectiveCamera, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { QualityTier } from './types';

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
  { p: 0.00, pos: [-0.08, 0.22, 4.85], look: [0.18, -0.04, 0.0], fov: 38, bg: '#ede4d2', keyColor: '#fff8ea', keyIntensity: 2.2, ambientIntensity: 0.95, rimIntensity: 1.5 },
  { p: 0.14, pos: [0.12, 0.26, 3.95], look: [0.22, -0.02, 0.0], fov: 37, bg: '#ede4d2', keyColor: '#fff6e4', keyIntensity: 2.3, ambientIntensity: 0.95, rimIntensity: 1.6 },
  { p: 0.28, pos: [0.82, 0.68, 4.35], look: [0.25, -0.18, -0.05], fov: 39, bg: '#f1e3c8', keyColor: '#ffecc6', keyIntensity: 2.4, ambientIntensity: 0.85, rimIntensity: 1.3 },
  { p: 0.45, pos: [0.15, 0.62, 4.15], look: [0.22, -0.08, 0.0], fov: 40, bg: '#f3e5ca', keyColor: '#ffe7bd', keyIntensity: 2.45, ambientIntensity: 0.85, rimIntensity: 1.4 },
  { p: 0.62, pos: [-0.36, 0.68, 2.75], look: [0.32, -0.36, 0.0], fov: 35, bg: '#ead8b8', keyColor: '#ffdba2', keyIntensity: 2.55, ambientIntensity: 0.78, rimIntensity: 1.75 },
  { p: 0.77, pos: [0.58, 0.48, 2.85], look: [0.52, -0.56, 0.04], fov: 34, bg: '#efe2c7', keyColor: '#ffebc5', keyIntensity: 2.6, ambientIntensity: 0.88, rimIntensity: 1.85 },
  { p: 0.90, pos: [-0.14, 1.02, 3.72], look: [0.18, -0.58, 0.16], fov: 43, bg: '#2a1d14', keyColor: '#ffd599', keyIntensity: 1.9, ambientIntensity: 0.65, rimIntensity: 1.2 },
  { p: 1.00, pos: [-0.10, 0.20, 4.45], look: [0.44, -0.16, 0.12], fov: 36, bg: '#ede4d2', keyColor: '#fff6e2', keyIntensity: 2.4, ambientIntensity: 0.98, rimIntensity: 1.75 },
];

const MOBILE_KEYS: KeyframePose[] = [
  { p: 0.00, pos: [0.0, 0.65, 5.85], look: [0.0, 0.46, 0.0], fov: 42, bg: '#ede4d2', keyColor: '#fff8ea', keyIntensity: 2.2, ambientIntensity: 0.95, rimIntensity: 1.4 },
  { p: 0.14, pos: [0.04, 0.58, 5.15], look: [0.0, 0.44, 0.0], fov: 41, bg: '#ede4d2', keyColor: '#fff6e4', keyIntensity: 2.3, ambientIntensity: 0.95, rimIntensity: 1.5 },
  { p: 0.28, pos: [0.35, 0.92, 5.35], look: [0.22, 0.34, 0.0], fov: 43, bg: '#f1e3c8', keyColor: '#ffecc6', keyIntensity: 2.4, ambientIntensity: 0.85, rimIntensity: 1.25 },
  { p: 0.45, pos: [0.12, 0.94, 5.25], look: [0.22, 0.32, 0.0], fov: 44, bg: '#f3e5ca', keyColor: '#ffe7bd', keyIntensity: 2.4, ambientIntensity: 0.85, rimIntensity: 1.3 },
  { p: 0.62, pos: [-0.12, 0.82, 3.45], look: [0.30, -0.04, 0.0], fov: 39, bg: '#ead8b8', keyColor: '#ffdba2', keyIntensity: 2.5, ambientIntensity: 0.8, rimIntensity: 1.6 },
  { p: 0.77, pos: [0.45, 0.82, 3.65], look: [0.58, -0.25, 0.05], fov: 38, bg: '#efe2c7', keyColor: '#ffebc5', keyIntensity: 2.55, ambientIntensity: 0.88, rimIntensity: 1.7 },
  { p: 0.90, pos: [0.0, 1.28, 4.65], look: [0.18, -0.18, 0.12], fov: 46, bg: '#2a1d14', keyColor: '#ffd599', keyIntensity: 1.9, ambientIntensity: 0.68, rimIntensity: 1.15 },
  { p: 1.00, pos: [0.0, 0.62, 5.65], look: [0.04, 0.38, 0.14], fov: 41, bg: '#ede4d2', keyColor: '#fff6e2', keyIntensity: 2.35, ambientIntensity: 0.98, rimIntensity: 1.65 },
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
  const pedestalRef = useRef<THREE.Group>(null);

  const tmpPosA = useMemo(() => new THREE.Vector3(), []);
  const tmpPosB = useMemo(() => new THREE.Vector3(), []);
  const tmpLookA = useMemo(() => new THREE.Vector3(), []);
  const tmpLookB = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const colA = useMemo(() => new THREE.Color(), []);
  const colB = useMemo(() => new THREE.Color(), []);

  const pedestalGeom = useMemo(() => new THREE.CylinderGeometry(1.48, 1.56, 0.08, 48), []);
  const pedestalRimGeom = useMemo(() => new THREE.TorusGeometry(1.5, 0.014, 10, 48), []);

  useEffect(() => {
    return () => {
      pedestalGeom.dispose();
      pedestalRimGeom.dispose();
    };
  }, [pedestalGeom, pedestalRimGeom]);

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

    if (pedestalRef.current) {
      const showHero = nextP < 0.16;
      const showFinale = nextP > 0.86;
      pedestalRef.current.visible = showHero || showFinale;
      if (showHero) {
        const px = isMobile ? 0.0 : 0.78;
        pedestalRef.current.position.set(px, -0.84, 0.0);
        pedestalRef.current.scale.set(1.0, 1.0, 1.0);
      } else if (showFinale) {
        const px = isMobile ? 0.0 : 0.75;
        pedestalRef.current.position.set(px, -0.84, 0.12);
        pedestalRef.current.scale.set(isMobile ? 1.15 : 1.48, 1.0, 1.05);
      }
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={['#ede4d2']} />
      <fog ref={fogRef} attach="fog" args={['#ede4d2', 6.2, 16.5]} />
      <PerspectiveCamera
        ref={cameraRef}
        makeDefault
        position={isMobile ? [0, 0.42, 5.55] : [-0.08, 0.22, 4.85]}
        fov={isMobile ? 42 : 38}
        near={0.1}
        far={40}
      />

      <ambientLight ref={ambientLightRef} intensity={0.95} color="#fff7ea" />
      <directionalLight
        ref={keyLightRef}
        position={[3.8, 5.5, 4.6]}
        intensity={2.2}
        color="#fff8ea"
        castShadow
        shadow-mapSize={[isMobile ? 512 : 1024, isMobile ? 512 : 1024]}
        shadow-bias={-0.0004}
      >
        <orthographicCamera attach="shadow-camera" args={[-4.5, 4.5, 4.5, -4.5, 0.5, 14]} />
      </directionalLight>

      <pointLight ref={rimLightRef} position={[-3.2, 2.4, -1.8]} intensity={1.5} color="#e5bc73" />
      <pointLight position={[3.0, -0.4, 2.5]} intensity={0.45} color="#d6e2d0" />

      <Sparkles
        count={isMobile ? 18 : 40}
        scale={[7.5, 4.2, 4.5]}
        size={isMobile ? 1.2 : 1.5}
        speed={0.14}
        opacity={0.28}
        color="#e9c883"
      />

      <ContactShadows
        position={[0.25, -0.818, 0.05]}
        opacity={0.34}
        scale={9}
        blur={2.4}
        far={3.5}
        resolution={isMobile ? 256 : 512}
      />

      <group ref={pedestalRef} position={[0.78, -0.84, 0]}>
        <mesh geometry={pedestalGeom} receiveShadow>
          <meshStandardMaterial color="#dfd4bf" roughness={0.62} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.041, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={pedestalRimGeom}>
          <meshStandardMaterial color="#b88b43" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      <Environment resolution={isMobile ? 128 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#fff7e8"
          scale={[6, 4, 1]}
          position={[0, 5, 3]}
          rotation={[Math.PI / 3, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#f4d59c"
          scale={[4, 5, 1]}
          position={[-5, 2, -2]}
          rotation={[0, Math.PI / 2.4, 0]}
        />
        <Lightformer
          form="circle"
          intensity={1.4}
          color="#ffffff"
          scale={3.5}
          position={[4, 2.5, 4]}
          rotation={[0, -Math.PI / 4, 0]}
        />
        <Lightformer
          form="ring"
          intensity={0.9}
          color="#234631"
          scale={8}
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
};
