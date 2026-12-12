import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { JunnuDessertModel } from './JunnuDessertModel';
import type { SurfaceTextureSet } from './textures';
import type { QualityTier } from './types';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface FamilyExperienceProps {
  progress: React.MutableRefObject<number>;
  woodTextures: SurfaceTextureSet;
  runnerTextures: SurfaceTextureSet;
  dessertTextures: SurfaceTextureSet;
  quality: QualityTier;
  demoTimeRef?: React.MutableRefObject<number>;
}

function createFlameHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const grad = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
    grad.addColorStop(0, 'rgba(255, 224, 130, 0.92)');
    grad.addColorStop(0.35, 'rgba(255, 168, 58, 0.45)');
    grad.addColorStop(0.7, 'rgba(255, 130, 35, 0.14)');
    grad.addColorStop(1, 'rgba(255, 120, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const FamilyExperience: React.FC<FamilyExperienceProps> = ({
  progress,
  woodTextures,
  runnerTextures,
  dessertTextures,
  quality,
  demoTimeRef,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const tastingSpoonRef = useRef<THREE.Group>(null);
  const lampFlameLightRef = useRef<THREE.PointLight>(null);
  const flameMeshRef = useRef<THREE.Mesh>(null);
  const flameHaloRef = useRef<THREE.Sprite>(null);
  const pendantRef = useRef<THREE.Group>(null);

  const isMobile = quality === 'mobile';
  const segs = isMobile ? 24 : 44;

  const geometries = useMemo(() => {
    const katoriPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.14, 0),
      new THREE.Vector2(0.24, 0.08),
      new THREE.Vector2(0.27, 0.18),
      new THREE.Vector2(0.24, 0.185),
      new THREE.Vector2(0.20, 0.09),
      new THREE.Vector2(0.12, 0.025),
      new THREE.Vector2(0, 0.025),
    ];
    const platePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.45, 0.045),
      new THREE.Vector2(0.43, 0.055),
      new THREE.Vector2(0.30, 0.02),
      new THREE.Vector2(0, 0.02),
    ];
    const centerPlatterPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.55, 0),
      new THREE.Vector2(0.72, 0.06),
      new THREE.Vector2(0.70, 0.075),
      new THREE.Vector2(0.50, 0.025),
      new THREE.Vector2(0, 0.025),
    ];

    const diyaPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.08, 0),
      new THREE.Vector2(0.04, 0.09),
      new THREE.Vector2(0.14, 0.14),
      new THREE.Vector2(0.12, 0.16),
      new THREE.Vector2(0.03, 0.11),
      new THREE.Vector2(0, 0.11),
    ];

    const pendantPts = [
      new THREE.Vector2(0.06, 0.42),
      new THREE.Vector2(0.14, 0.34),
      new THREE.Vector2(0.44, 0.14),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.53, 0.0),
      new THREE.Vector2(0.41, 0.13),
      new THREE.Vector2(0.06, 0.38),
    ];

    return {
      diningTable: new THREE.BoxGeometry(12.5, 0.28, 6.8),
      backWall: new THREE.BoxGeometry(15.0, 5.8, 0.2),
      runner: new THREE.BoxGeometry(2.4, 0.015, 5.2),
      katori: new THREE.LatheGeometry(katoriPts, segs),
      sidePlate: new THREE.LatheGeometry(platePts, segs),
      centerPlatter: new THREE.LatheGeometry(centerPlatterPts, segs),
      diyaStand: new THREE.LatheGeometry(diyaPts, segs),
      flame: new THREE.ConeGeometry(0.036, 0.13, 14),
      pendantDome: new THREE.LatheGeometry(pendantPts, segs),
      pendantCord: new THREE.CylinderGeometry(0.012, 0.012, 2.2, 8),
      biteCube: new THREE.BoxGeometry(0.15, 0.13, 0.14),
      spoonBowl: new THREE.SphereGeometry(0.07, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      spoonStem: new THREE.CylinderGeometry(0.011, 0.015, 0.44, 10),
    };
  }, [segs]);

  const materials = useMemo(() => {
    const tableWoodMat = new THREE.MeshStandardMaterial({
      map: woodTextures.map,
      bumpMap: woodTextures.bumpMap,
      bumpScale: 0.016,
      color: '#623f26',
      roughness: 0.48,
      metalness: 0.04,
    });
    const runnerMat = new THREE.MeshStandardMaterial({
      map: runnerTextures.map,
      bumpMap: runnerTextures.bumpMap,
      bumpScale: 0.012,
      roughness: 0.86,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d4a34c',
      metalness: 0.88,
      roughness: 0.22,
    });
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: '#ebe2d1',
      roughness: 0.28,
      clearcoat: 0.4,
      envMapIntensity: 0.45,
    });
    const katoriJunnuMat = new THREE.MeshPhysicalMaterial({
      map: dessertTextures.map,
      bumpMap: dessertTextures.bumpMap,
      bumpScale: 0.008,
      color: '#ebc978',
      roughness: 0.2,
      clearcoat: 0.75,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      color: '#ffe285',
    });
    const flameHaloTex = createFlameHaloTexture();
    const flameHaloMat = new THREE.SpriteMaterial({
      map: flameHaloTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#3c2719',
      roughness: 0.9,
      metalness: 0.02,
    });

    return { tableWoodMat, wallMat, runnerMat, brassMat, ceramicMat, katoriJunnuMat, flameMat, flameHaloMat, flameHaloTex };
  }, [woodTextures, runnerTextures, dessertTextures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      materials.flameHaloTex.dispose();
      Object.values(materials).forEach((m) => {
        if ('dispose' in m && typeof m.dispose === 'function') m.dispose();
      });
    };
  }, [geometries, materials]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const p = progress.current;
    const tSec = demoTimeRef ? demoTimeRef.current : clock.elapsedTime;
    const active = p > 0.78 && p < 0.935;
    groupRef.current.visible = active;
    if (!active) return;

    const enterT = smoothstep(0.785, 0.835, p);
    const exitT = smoothstep(0.895, 0.935, p);

    groupRef.current.position.set(0, THREE.MathUtils.lerp(-0.9, 0, enterT) - exitT * 0.9, 0);

    if (pendantRef.current) {
      pendantRef.current.rotation.z = Math.sin(tSec * 0.9) * 0.02;
    }

    const flicker = 1.0 + Math.sin(tSec * 7.5) * 0.12 + Math.cos(tSec * 11.2) * 0.06;
    const lampAlpha = enterT * (1 - exitT);
    if (lampFlameLightRef.current) {
      lampFlameLightRef.current.intensity = 3.2 * flicker * lampAlpha;
    }
    if (flameMeshRef.current) {
      flameMeshRef.current.scale.set(1, flicker, 1);
    }
    if (flameHaloRef.current) {
      flameHaloRef.current.scale.setScalar(0.38 + flicker * 0.08);
    }

    if (tastingSpoonRef.current) {
      const liftPhase = smoothstep(0.815, 0.888, p);
      const scoopX = THREE.MathUtils.lerp(1.22, 0.98, liftPhase);
      const scoopY = -0.58 + liftPhase * 0.36 + Math.sin(liftPhase * Math.PI) * 0.08;
      const scoopZ = THREE.MathUtils.lerp(0.82, 1.24, liftPhase);
      const tiltX = THREE.MathUtils.lerp(0.08, -0.16, liftPhase);
      const tiltY = THREE.MathUtils.lerp(-0.55, -0.25, liftPhase);

      tastingSpoonRef.current.position.set(scoopX, scoopY, scoopZ);
      tastingSpoonRef.current.rotation.set(tiltX, tiltY, 0);
    }
  });

  // Shifted right-of-center (+0.38) so left editorial text stays completely clear
  const seatSettings = [
    { pos: [-0.72, -0.81, 0.86] as [number, number, number], rotY: 0.45 },
    { pos: [1.45, -0.81, 0.86] as [number, number, number], rotY: -0.52 },
    { pos: [-0.78, -0.81, -0.76] as [number, number, number], rotY: 2.35 },
    { pos: [1.56, -0.81, -0.72] as [number, number, number], rotY: -2.45 },
  ];

  return (
    <group ref={groupRef} name="family-dining-experience" visible={false}>
      <mesh position={[0, -0.96, 0]} geometry={geometries.diningTable} material={materials.tableWoodMat} receiveShadow />
      <mesh position={[0, 1.2, -3.1]} geometry={geometries.backWall} material={materials.wallMat} receiveShadow />

      <mesh position={[0.45, -0.815, 0]} geometry={geometries.runner} material={materials.runnerMat} receiveShadow />

      <group position={[0.62, -0.805, 0.0]}>
        <mesh geometry={geometries.centerPlatter} material={materials.ceramicMat} castShadow receiveShadow />
        <JunnuDessertModel
          dessertTextures={dessertTextures}
          mode="platter-stack"
          progress={progress}
          quality={quality}
          demoTimeRef={demoTimeRef}
        />
      </group>

      {seatSettings.map((seat, idx) => (
        <group key={idx} position={seat.pos} rotation={[0, seat.rotY, 0]}>
          <mesh geometry={geometries.sidePlate} material={materials.ceramicMat} castShadow receiveShadow />
          <mesh position={[0, 0.02, 0]} geometry={geometries.katori} material={materials.brassMat} castShadow receiveShadow />
          <mesh position={[0, 0.09, 0]} geometry={geometries.biteCube} material={materials.katoriJunnuMat} castShadow />
        </group>
      ))}

      <group ref={tastingSpoonRef} position={[1.22, -0.68, 0.95]}>
        <mesh
          position={[0, 0.0, -0.18]}
          rotation={[Math.PI, 0, 0]}
          scale={[0.9, 0.5, 1.3]}
          geometry={geometries.spoonBowl}
          material={materials.brassMat}
          castShadow
        />
        <mesh
          position={[0, 0.01, 0.08]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={geometries.spoonStem}
          material={materials.brassMat}
          castShadow
        />
        <mesh position={[0, 0.032, -0.18]} scale={[0.72, 0.72, 0.72]} geometry={geometries.biteCube} material={materials.katoriJunnuMat} castShadow />
      </group>

      {/* Traditional brass diya lamp with glowing flame & warm halo */}
      <group position={[-0.24, -0.81, -0.42]}>
        <mesh geometry={geometries.diyaStand} material={materials.brassMat} castShadow />
        <mesh ref={flameMeshRef} position={[0, 0.22, 0]} geometry={geometries.flame} material={materials.flameMat} />
        <sprite ref={flameHaloRef} position={[0, 0.23, 0]} scale={[0.42, 0.42, 1]} material={materials.flameHaloMat} />
        <pointLight ref={lampFlameLightRef} position={[0, 0.34, 0]} color="#ffbe68" intensity={3.2} distance={5.2} />
      </group>

      <group ref={pendantRef} position={[0.62, 1.95, 0.0]}>
        <mesh geometry={geometries.pendantDome} material={materials.brassMat} />
        <mesh position={[0, 1.45, 0]} geometry={geometries.pendantCord} material={materials.brassMat} />
      </group>
    </group>
  );
};
