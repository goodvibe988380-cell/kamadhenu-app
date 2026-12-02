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
}

/**
 * Scene 06 — Emotional Indian Family Dining Table Experience:
 * Four warm gathered family place settings around the central steaming platter
 * of Kamadhenu Junnu, illuminated by a flickering brass diya lamp & overhead pendant,
 * with a natural tasting spoon lift conveying shared family warmth without robotic mannequins.
 */
export const FamilyExperience: React.FC<FamilyExperienceProps> = ({
  progress,
  woodTextures,
  runnerTextures,
  dessertTextures,
  quality,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const tastingSpoonRef = useRef<THREE.Group>(null);
  const lampFlameLightRef = useRef<THREE.PointLight>(null);
  const flameMeshRef = useRef<THREE.Mesh>(null);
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
      diningTable: new THREE.BoxGeometry(11.5, 0.28, 6.2),
      backWall: new THREE.BoxGeometry(14.0, 5.2, 0.2),
      runner: new THREE.BoxGeometry(2.4, 0.015, 5.2),
      katori: new THREE.LatheGeometry(katoriPts, segs),
      sidePlate: new THREE.LatheGeometry(platePts, segs),
      centerPlatter: new THREE.LatheGeometry(centerPlatterPts, segs),
      diyaStand: new THREE.LatheGeometry(diyaPts, segs),
      flame: new THREE.ConeGeometry(0.03, 0.11, 12),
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
      color: '#5a3a22',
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
      color: '#faf4e6',
      roughness: 0.18,
      clearcoat: 0.72,
    });
    const katoriJunnuMat = new THREE.MeshPhysicalMaterial({
      map: dessertTextures.map,
      bumpMap: dessertTextures.bumpMap,
      bumpScale: 0.008,
      color: '#ebc978',
      roughness: 0.22,
      clearcoat: 0.7,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      color: '#ffcf6b',
    });

    const wallMat = new THREE.MeshStandardMaterial({
      color: '#2b1d14',
      roughness: 0.92,
      metalness: 0.02,
    });

    return { tableWoodMat, wallMat, runnerMat, brassMat, ceramicMat, katoriJunnuMat, flameMat };
  }, [woodTextures, runnerTextures, dessertTextures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const p = progress.current;
    const active = p > 0.75 && p < 0.93;
    groupRef.current.visible = active;
    if (!active) return;

    const enterT = smoothstep(0.75, 0.81, p);
    const exitT = smoothstep(0.88, 0.93, p);

    groupRef.current.position.set(0, THREE.MathUtils.lerp(-0.9, 0, enterT) - exitT * 0.9, 0);

    // Subtle organic swaying brass pendant lamp overhead
    if (pendantRef.current) {
      pendantRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.02;
    }

    // Warm brass diya gentle flame flicker
    const flicker = 1.0 + Math.sin(clock.elapsedTime * 7.5) * 0.12 + Math.cos(clock.elapsedTime * 11.2) * 0.06;
    const lampAlpha = (enterT * (1 - exitT));
    if (lampFlameLightRef.current) {
      lampFlameLightRef.current.intensity = 2.6 * flicker * lampAlpha;
    }
    if (flameMeshRef.current) {
      flameMeshRef.current.scale.set(1, flicker, 1);
    }

    // Emotional shared tasting moment: foreground spoon gracefully scoops & lifts a warm slice
    if (tastingSpoonRef.current) {
      const liftPhase = smoothstep(0.79, 0.87, p);
      const scoopX = THREE.MathUtils.lerp(0.86, 0.62, liftPhase);
      const scoopY = -0.58 + liftPhase * 0.38 + Math.sin(liftPhase * Math.PI) * 0.08;
      const scoopZ = THREE.MathUtils.lerp(0.82, 1.24, liftPhase);
      const tiltX = THREE.MathUtils.lerp(0.08, -0.16, liftPhase);
      const tiltY = THREE.MathUtils.lerp(-0.55, -0.25, liftPhase);

      tastingSpoonRef.current.position.set(scoopX, scoopY, scoopZ);
      tastingSpoonRef.current.rotation.set(tiltX, tiltY, 0);
    }
  });

  const seatSettings = [
    { pos: [-1.18, -0.81, 0.85] as [number, number, number], rotY: 0.45 }, // Parent Left
    { pos: [1.05, -0.81, 0.85] as [number, number, number], rotY: -0.52 }, // Foreground Child / Diner
    { pos: [-1.25, -0.81, -0.78] as [number, number, number], rotY: 2.35 }, // Elder Back-Left
    { pos: [1.22, -0.81, -0.72] as [number, number, number], rotY: -2.45 }, // Parent Back-Right
  ];

  return (
    <group ref={groupRef} name="family-dining-experience" visible={false}>
      {/* Warm teak family dining table surface at y = -0.82 */}
      <mesh position={[0, -0.96, 0]} geometry={geometries.diningTable} material={materials.tableWoodMat} receiveShadow />
      {/* Cozy evening wood dining room wall behind table */}
      <mesh position={[0, 1.2, -3.0]} geometry={geometries.backWall} material={materials.wallMat} receiveShadow />

      {/* Artisanal woven gold-bordered runner down center */}
      <mesh position={[0.1, -0.815, 0]} geometry={geometries.runner} material={materials.runnerMat} receiveShadow />

      {/* Central shared serving platter of Junnu */}
      <group position={[0.25, -0.805, 0.0]}>
        <mesh geometry={geometries.centerPlatter} material={materials.ceramicMat} castShadow receiveShadow />
        <JunnuDessertModel
          dessertTextures={dessertTextures}
          mode="platter-stack"
          progress={progress}
          quality={quality}
        />
      </group>

      {/* Four gathered family bowls & plates around table */}
      {seatSettings.map((seat, idx) => (
        <group key={idx} position={seat.pos} rotation={[0, seat.rotY, 0]}>
          <mesh geometry={geometries.sidePlate} material={materials.ceramicMat} castShadow receiveShadow />
          <mesh position={[0, 0.02, 0]} geometry={geometries.katori} material={materials.brassMat} castShadow receiveShadow />
          <mesh position={[0, 0.09, 0]} geometry={geometries.biteCube} material={materials.katoriJunnuMat} castShadow />
        </group>
      ))}

      {/* Animated foreground tasting spoon lifting a fresh warm bite of Junnu */}
      <group ref={tastingSpoonRef} position={[0.88, -0.68, 0.95]}>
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

      {/* Traditional brass diya lamp on centerpiece tray adding family warmth */}
      <group position={[-0.65, -0.81, -0.45]}>
        <mesh geometry={geometries.diyaStand} material={materials.brassMat} castShadow />
        <mesh ref={flameMeshRef} position={[0, 0.21, 0]} geometry={geometries.flame} material={materials.flameMat} />
        <pointLight ref={lampFlameLightRef} position={[0, 0.3, 0]} color="#ffbe68" intensity={2.4} distance={4.5} />
      </group>

      {/* Overhead traditional brass dining pendant dome */}
      <group ref={pendantRef} position={[0.25, 1.95, 0.0]}>
        <mesh geometry={geometries.pendantDome} material={materials.brassMat} />
        <mesh position={[0, 1.45, 0]} geometry={geometries.pendantCord} material={materials.brassMat} />
      </group>
    </group>
  );
};
