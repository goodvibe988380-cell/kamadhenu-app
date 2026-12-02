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

interface ServingSceneProps {
  progress: React.MutableRefObject<number>;
  dessertTextures: SurfaceTextureSet;
  runnerTextures: SurfaceTextureSet;
  woodTextures: SurfaceTextureSet;
  quality: QualityTier;
}

export const ServingScene: React.FC<ServingSceneProps> = ({
  progress,
  dessertTextures,
  runnerTextures,
  woodTextures,
  quality,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const cuttingBoardGroupRef = useRef<THREE.Group>(null);
  const heroPlatterGroupRef = useRef<THREE.Group>(null);

  const isMobile = quality === 'mobile';
  const segs = isMobile ? 32 : 56;

  const geometries = useMemo(() => {
    // Ivory ceramic plate profile via LatheGeometry
    const platePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.45, 0.0),
      new THREE.Vector2(0.68, 0.055),
      new THREE.Vector2(0.75, 0.09),
      new THREE.Vector2(0.73, 0.105),
      new THREE.Vector2(0.62, 0.065),
      new THREE.Vector2(0.42, 0.03),
      new THREE.Vector2(0.0, 0.028),
    ];
    const plateGeom = new THREE.LatheGeometry(platePts, segs);
    const goldRimGeom = new THREE.TorusGeometry(0.735, 0.011, 10, segs);
    goldRimGeom.rotateX(Math.PI / 2);

    const cuttingBoardGeom = new THREE.CylinderGeometry(0.64, 0.66, 0.055, segs);
    const cuttingBoardRimGeom = new THREE.TorusGeometry(0.65, 0.014, 8, segs);
    cuttingBoardRimGeom.rotateX(Math.PI / 2);

    const wovenMatGeom = new THREE.BoxGeometry(1.78, 0.014, 1.32);

    // Traditional brass dessert spoon geometry
    const spoonBowlGeom = new THREE.SphereGeometry(0.075, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    spoonBowlGeom.scale(0.82, 0.45, 1.25);
    const spoonStemGeom = new THREE.CylinderGeometry(0.011, 0.016, 0.46, 10);

    return {
      plateGeom,
      goldRimGeom,
      cuttingBoardGeom,
      cuttingBoardRimGeom,
      wovenMatGeom,
      spoonBowlGeom,
      spoonStemGeom,
    };
  }, [segs]);

  const materials = useMemo(() => {
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: '#fbf6ec',
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#cfa152',
      metalness: 0.88,
      roughness: 0.2,
    });
    const teakBoardMat = new THREE.MeshStandardMaterial({
      map: woodTextures.map,
      bumpMap: woodTextures.bumpMap,
      bumpScale: 0.012,
      color: '#734b2e',
      roughness: 0.52,
    });
    const runnerMat = new THREE.MeshStandardMaterial({
      map: runnerTextures.map,
      bumpMap: runnerTextures.bumpMap,
      bumpScale: 0.01,
      roughness: 0.88,
      metalness: 0.02,
    });

    return { ceramicMat, brassMat, teakBoardMat, runnerMat };
  }, [woodTextures, runnerTextures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(({ clock }) => {
    if (!rootRef.current) return;
    const p = progress.current;

    // Active during Scene 05 Serving (0.60..0.79) AND Scene 07 Finale pairing (0.87..1.00)
    const isServing = p > 0.60 && p < 0.80;
    const isFinale = p > 0.87;
    rootRef.current.visible = isServing || isFinale;
    if (!rootRef.current.visible) return;

    if (isServing) {
      const enterS5 = smoothstep(0.61, 0.67, p);
      const exitS5 = smoothstep(0.75, 0.80, p);
      rootRef.current.position.set(0, THREE.MathUtils.lerp(-0.35, 0, enterS5) - exitS5 * 0.45, 0);
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(0.86, 1.0, enterS5) * (1 - exitS5 * 0.12));

      if (cuttingBoardGroupRef.current) {
        cuttingBoardGroupRef.current.visible = true;
        cuttingBoardGroupRef.current.position.set(0.08, -0.79, -0.42);
        cuttingBoardGroupRef.current.scale.setScalar(0.88);
      }

      if (heroPlatterGroupRef.current) {
        heroPlatterGroupRef.current.position.set(1.16, -0.80, 0.24);
        heroPlatterGroupRef.current.rotation.set(0, Math.sin(clock.elapsedTime * 0.3) * 0.03, 0);
        heroPlatterGroupRef.current.scale.setScalar(1.0);
      }
    } else if (isFinale) {
      const enterFin = smoothstep(0.87, 0.94, p);
      rootRef.current.position.set(0, THREE.MathUtils.lerp(-0.4, 0, enterFin), 0);
      rootRef.current.scale.setScalar(1.0);

      if (cuttingBoardGroupRef.current) {
        cuttingBoardGroupRef.current.visible = false;
      }

      if (heroPlatterGroupRef.current) {
        const finalePlateX = isMobile ? 0.36 : 1.14;
        const finalePlateY = isMobile ? -0.64 : -0.64;
        const finalePlateZ = isMobile ? 0.30 : 0.14;
        heroPlatterGroupRef.current.position.set(
          THREE.MathUtils.lerp(finalePlateX + 0.75, finalePlateX, enterFin),
          finalePlateY,
          finalePlateZ
        );
        heroPlatterGroupRef.current.rotation.set(0, -0.22 + Math.sin(clock.elapsedTime * 0.35) * 0.04, 0);
        heroPlatterGroupRef.current.scale.setScalar(isMobile ? 0.68 : 0.72);
      }
    }
  });

  return (
    <group ref={rootRef} name="serving-scene-assembly" visible={false}>
      {/* Left/Rear Serving Block with Steamed Junnu & Moving Portion Slice */}
      <group ref={cuttingBoardGroupRef} position={[-0.62, -0.79, -0.2]}>
        <mesh geometry={geometries.cuttingBoardGeom} material={materials.teakBoardMat} castShadow receiveShadow />
        <mesh position={[0, 0.025, 0]} geometry={geometries.cuttingBoardRimGeom} material={materials.brassMat} />
        <JunnuDessertModel
          dessertTextures={dessertTextures}
          mode="cutting-tray"
          progress={progress}
          quality={quality}
        />
      </group>

      {/* Hero Serving Platter + Woven Runner + Plated Junnu Pieces + Dessert Spoon */}
      <group ref={heroPlatterGroupRef} position={[0.78, -0.80, 0.14]}>
        <mesh position={[0, 0.0, 0]} geometry={geometries.wovenMatGeom} material={materials.runnerMat} receiveShadow />
        <mesh position={[0, 0.015, 0]} geometry={geometries.plateGeom} material={materials.ceramicMat} castShadow receiveShadow />
        <mesh position={[0, 0.11, 0]} geometry={geometries.goldRimGeom} material={materials.brassMat} />

        {/* Finished plated Junnu pieces */}
        <JunnuDessertModel
          dessertTextures={dessertTextures}
          mode="platter-stack"
          progress={progress}
          quality={quality}
        />

        {/* Heirloom brass dessert spoon resting alongside platter */}
        <group position={[0.74, 0.032, 0.16]} rotation={[0, -0.25, 0]}>
          <mesh
            position={[0, 0.01, -0.24]}
            rotation={[Math.PI, 0, 0]}
            geometry={geometries.spoonBowlGeom}
            material={materials.brassMat}
            castShadow
          />
          <mesh
            position={[0, 0.012, 0.02]}
            rotation={[Math.PI / 2, 0, 0]}
            geometry={geometries.spoonStemGeom}
            material={materials.brassMat}
            castShadow
          />
        </group>
      </group>
    </group>
  );
};
