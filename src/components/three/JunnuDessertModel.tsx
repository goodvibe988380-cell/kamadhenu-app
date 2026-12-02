import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SurfaceTextureSet } from './textures';
import type { QualityTier } from './types';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Builds a subtly tapered, beveled rectangular Junnu custard slice geometry
 * with rounded organic shoulders so edges catch soft appetizing macro light.
 */
function buildBeveledJunnuPiece(
  w: number,
  h: number,
  d: number,
  bevel = 0.028
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = w * 0.5 - bevel;
  const hd = d * 0.5 - bevel;
  const r = 0.02;

  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, h - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geom.rotateX(-Math.PI / 2);
  geom.center();
  return geom;
}

interface JunnuDessertModelProps {
  dessertTextures: SurfaceTextureSet;
  mode: 'platter-stack' | 'cutting-tray';
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
}

export const JunnuDessertModel: React.FC<JunnuDessertModelProps> = ({
  dessertTextures,
  mode,
  progress,
}) => {
  const movingSliceRef = useRef<THREE.Group>(null);
  const serverBladeRef = useRef<THREE.Group>(null);

  const geometries = useMemo(() => {
    const heroPiece = buildBeveledJunnuPiece(0.28, 0.24, 0.24, 0.026);
    const smallPiece = buildBeveledJunnuPiece(0.24, 0.21, 0.21, 0.024);
    const wholeCake = new THREE.CylinderGeometry(0.46, 0.49, 0.26, 36);
    const caramelCap = new THREE.CylinderGeometry(0.458, 0.46, 0.032, 36);
    const serverBlade = new THREE.BoxGeometry(0.32, 0.012, 0.26);
    const serverHandle = new THREE.CylinderGeometry(0.015, 0.02, 0.58, 12);

    return { heroPiece, smallPiece, wholeCake, caramelCap, serverBlade, serverHandle };
  }, []);

  const materials = useMemo(() => {
    const junnuMat = new THREE.MeshPhysicalMaterial({
      map: dessertTextures.map,
      bumpMap: dessertTextures.bumpMap,
      bumpScale: 0.008,
      color: '#f7e5b4',
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      sheen: 0.45,
      sheenColor: new THREE.Color('#fff5dc'),
      reflectivity: 0.6,
    });

    const caramelCapMat = new THREE.MeshPhysicalMaterial({
      color: '#cf9440',
      bumpMap: dessertTextures.bumpMap,
      bumpScale: 0.006,
      roughness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.14,
    });

    const brassServerMat = new THREE.MeshStandardMaterial({
      color: '#d4a656',
      metalness: 0.88,
      roughness: 0.2,
    });

    return { junnuMat, caramelCapMat, brassServerMat };
  }, [dessertTextures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(({ clock }) => {
    if (mode !== 'cutting-tray') return;
    const p = progress.current;

    // Portioning transfer: slice gently separates from steamed loaf & arrives on platter (0.64 -> 0.74)
    const liftT = smoothstep(0.64, 0.69, p);
    const moveT = smoothstep(0.67, 0.73, p);
    const dropT = smoothstep(0.71, 0.75, p);

    if (movingSliceRef.current) {
      const mx = THREE.MathUtils.lerp(0.28, 1.18, moveT);
      const my = 0.13 + Math.sin(moveT * Math.PI) * 0.14 + (liftT - dropT) * 0.06;
      const mz = THREE.MathUtils.lerp(-0.18, 0.56, moveT);
      const mrY = THREE.MathUtils.lerp(0.18, -0.24, moveT);

      movingSliceRef.current.position.set(mx, my, mz);
      movingSliceRef.current.rotation.set(0, mrY, 0);
      const wobble = dropT > 0.4 && dropT < 0.99 ? Math.sin(clock.elapsedTime * 18) * 0.025 * (1 - dropT) : 0;
      movingSliceRef.current.rotation.z = wobble;
    }

    if (serverBladeRef.current) {
      serverBladeRef.current.visible = p > 0.63 && p < 0.77;
      const sx = THREE.MathUtils.lerp(0.28, 1.18, moveT) + dropT * 0.65;
      const sy = 0.005 + Math.sin(moveT * Math.PI) * 0.14 + (liftT - dropT) * 0.06;
      const sz = THREE.MathUtils.lerp(-0.18, 0.56, moveT);
      serverBladeRef.current.position.set(sx, sy, sz);
      serverBladeRef.current.rotation.set(0, -0.15, 0);
    }
  });

  if (mode === 'cutting-tray') {
    return (
      <group name="junnu-cutting-assembly">
        {/* Steamed whole Junnu loaf awaiting slicing */}
        <group position={[0, 0.14, -0.24]}>
          <mesh geometry={geometries.wholeCake} material={materials.junnuMat} castShadow receiveShadow />
          <mesh position={[0, 0.125, 0]} geometry={geometries.caramelCap} material={materials.caramelCapMat} castShadow />
        </group>

        {/* Portion slice lifting & plating smoothly */}
        <group ref={movingSliceRef} position={[0.28, 0.13, -0.18]}>
          <mesh geometry={geometries.heroPiece} material={materials.junnuMat} castShadow receiveShadow />
          <mesh position={[0, 0.115, 0]} scale={[0.28, 0.028, 0.24]}>
            <boxGeometry args={[1, 1, 1]} />
            <primitive object={materials.caramelCapMat} attach="material" />
          </mesh>
        </group>

        {/* Brass pastry server spatula */}
        <group ref={serverBladeRef} position={[0.28, 0.005, -0.18]}>
          <mesh geometry={geometries.serverBlade} material={materials.brassServerMat} castShadow />
          <mesh
            position={[0.38, 0.08, 0]}
            rotation={[0, 0, Math.PI * 0.42]}
            geometry={geometries.serverHandle}
            material={materials.brassServerMat}
            castShadow
          />
        </group>
      </group>
    );
  }

  // Platter stack arrangement (used in ServingScene hero plate, Family table & Scene 07 Finale)
  return (
    <group name="junnu-platter-pieces">
      <group position={[-0.18, 0.15, 0.06]} rotation={[0, 0.16, 0]}>
        <mesh geometry={geometries.heroPiece} material={materials.junnuMat} castShadow receiveShadow />
        <mesh position={[0, 0.116, 0]} scale={[0.26, 0.026, 0.22]}>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={materials.caramelCapMat} attach="material" />
        </mesh>
      </group>

      <group position={[0.16, 0.14, 0.12]} rotation={[0, -0.28, 0]}>
        <mesh geometry={geometries.smallPiece} material={materials.junnuMat} castShadow receiveShadow />
        <mesh position={[0, 0.102, 0]} scale={[0.22, 0.025, 0.19]}>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={materials.caramelCapMat} attach="material" />
        </mesh>
      </group>

      <group position={[-0.02, 0.14, -0.2]} rotation={[0, 0.35, 0]}>
        <mesh geometry={geometries.smallPiece} material={materials.junnuMat} castShadow receiveShadow />
        <mesh position={[0, 0.102, 0]} scale={[0.22, 0.025, 0.19]}>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={materials.caramelCapMat} attach="material" />
        </mesh>
      </group>
    </group>
  );
};
