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
  demoTimeRef?: React.MutableRefObject<number>;
}

export const ServingScene: React.FC<ServingSceneProps> = ({
  progress,
  dessertTextures,
  runnerTextures,
  woodTextures,
  quality,
  demoTimeRef,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const cuttingBoardGroupRef = useRef<THREE.Group>(null);
  const heroPlatterGroupRef = useRef<THREE.Group>(null);

  const isMobile = quality === 'mobile';
  const segs = isMobile ? 24 : 38;

  const geometries = useMemo(() => {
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
      color: '#ebe2d1',
      roughness: 0.28,
      metalness: 0.02,
      clearcoat: 0.4,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.45,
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
    const tSec = demoTimeRef ? demoTimeRef.current : clock.elapsedTime;

    // Active during Beat 6 Serving (0.64..0.81) AND Beat 8 Finale pairing (0.895..1.00)
    const isServing = p > 0.64 && p < 0.81;
    const isFinale = p > 0.895;
    rootRef.current.visible = isServing || isFinale;
    if (!rootRef.current.visible) return;

    if (isServing) {
      const enterS5 = smoothstep(0.65, 0.70, p);
      const exitS5 = smoothstep(0.77, 0.81, p);
      rootRef.current.position.set(0, THREE.MathUtils.lerp(-0.35, 0, enterS5) - exitS5 * 0.45, 0);
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(0.86, 1.0, enterS5) * (1 - exitS5 * 0.12));

      if (cuttingBoardGroupRef.current) {
        cuttingBoardGroupRef.current.visible = true;
        cuttingBoardGroupRef.current.position.set(0.32, -0.79, -0.34);
        cuttingBoardGroupRef.current.scale.setScalar(0.86);
      }

      if (heroPlatterGroupRef.current) {
        heroPlatterGroupRef.current.position.set(1.24, -0.80, 0.22);
        heroPlatterGroupRef.current.rotation.set(0, Math.sin(tSec * 0.3) * 0.03, 0);
        heroPlatterGroupRef.current.scale.setScalar(0.94);
      }
    } else if (isFinale) {
      const enterFin = smoothstep(0.895, 0.955, p);
      rootRef.current.position.set(0, THREE.MathUtils.lerp(-0.4, 0, enterFin), 0);
      rootRef.current.scale.setScalar(1.0);

      if (cuttingBoardGroupRef.current) {
        cuttingBoardGroupRef.current.visible = false;
      }

      if (heroPlatterGroupRef.current) {
        const finalePlateX = isMobile ? 0.36 : 1.24;
        const finalePlateY = isMobile ? -0.64 : -0.60;
        const finalePlateZ = isMobile ? 0.30 : 0.14;
        heroPlatterGroupRef.current.position.set(
          THREE.MathUtils.lerp(finalePlateX + 0.75, finalePlateX, enterFin),
          finalePlateY,
          finalePlateZ
        );
        heroPlatterGroupRef.current.rotation.set(0, -0.22 + Math.sin(tSec * 0.35) * 0.04, 0);
        heroPlatterGroupRef.current.scale.setScalar(isMobile ? 0.68 : 0.72);
      }
    }
  });

  return (
    <group ref={rootRef} name="serving-scene-assembly" visible={false}>
      <group ref={cuttingBoardGroupRef} position={[0.32, -0.79, -0.34]}>
        <mesh geometry={geometries.cuttingBoardGeom} material={materials.teakBoardMat} castShadow receiveShadow />
        <mesh position={[0, 0.025, 0]} geometry={geometries.cuttingBoardRimGeom} material={materials.brassMat} />
        <JunnuDessertModel
          dessertTextures={dessertTextures}
          mode="cutting-tray"
          progress={progress}
          quality={quality}
          demoTimeRef={demoTimeRef}
        />
      </group>

      <group ref={heroPlatterGroupRef} position={[1.24, -0.80, 0.22]}>
        <mesh position={[0, 0.0, 0]} geometry={geometries.wovenMatGeom} material={materials.runnerMat} receiveShadow />
        <mesh position={[0, 0.015, 0]} geometry={geometries.plateGeom} material={materials.ceramicMat} castShadow receiveShadow />
        <mesh position={[0, 0.11, 0]} geometry={geometries.goldRimGeom} material={materials.brassMat} />

        <JunnuDessertModel
          dessertTextures={dessertTextures}
          mode="platter-stack"
          progress={progress}
          quality={quality}
          demoTimeRef={demoTimeRef}
        />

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
