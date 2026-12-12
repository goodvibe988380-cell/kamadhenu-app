import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SurfaceTextureSet } from './textures';
import type { QualityTier } from './types';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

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
  demoTimeRef?: React.MutableRefObject<number>;
}

export const JunnuDessertModel: React.FC<JunnuDessertModelProps> = ({
  dessertTextures,
  mode,
  progress,
  demoTimeRef,
}) => {
  const movingSliceRef = useRef<THREE.Group>(null);
  const serverBladeRef = useRef<THREE.Group>(null);

  const geometries = useMemo(() => {
    const heroPiece = buildBeveledJunnuPiece(0.28, 0.24, 0.24, 0.026);
    const smallPiece = buildBeveledJunnuPiece(0.24, 0.21, 0.21, 0.024);
    const wholeCake = new THREE.CylinderGeometry(0.46, 0.49, 0.26, 36);
    const caramelCap = new THREE.CylinderGeometry(0.458, 0.46, 0.032, 36);
    const serverBlade = new THREE.BoxGeometry(0.30, 0.010, 0.26);
    const serverHandle = new THREE.CylinderGeometry(0.015, 0.02, 0.56, 12);
    const garnishFleck = new THREE.SphereGeometry(0.014, 6, 6);

    return { heroPiece, smallPiece, wholeCake, caramelCap, serverBlade, serverHandle, garnishFleck };
  }, []);

  const materials = useMemo(() => {
    const junnuMat = new THREE.MeshPhysicalMaterial({
      map: dessertTextures.map,
      bumpMap: dessertTextures.bumpMap,
      bumpScale: 0.008,
      color: '#f8e7b8',
      roughness: 0.20,
      metalness: 0.0,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      sheen: 0.48,
      sheenColor: new THREE.Color('#fff6de'),
      reflectivity: 0.65,
    });

    const caramelCapMat = new THREE.MeshPhysicalMaterial({
      color: '#cf923d',
      bumpMap: dessertTextures.bumpMap,
      bumpScale: 0.006,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });

    const brassServerMat = new THREE.MeshStandardMaterial({
      color: '#d4a656',
      metalness: 0.88,
      roughness: 0.2,
    });

    const garnishMat = new THREE.MeshStandardMaterial({
      color: '#6b8c42',
      roughness: 0.65,
      metalness: 0.0,
    });

    return { junnuMat, caramelCapMat, brassServerMat, garnishMat };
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
    const tSec = demoTimeRef ? demoTimeRef.current : clock.elapsedTime;

    // Portioning transfer during Beat 6 (0.675 -> 0.768)
    const liftT = smoothstep(0.675, 0.715, p);
    const moveT = smoothstep(0.695, 0.75, p);
    const dropT = smoothstep(0.738, 0.77, p);

    if (movingSliceRef.current) {
      const mx = THREE.MathUtils.lerp(0.28, 1.02, moveT);
      const my = 0.165 + Math.sin(moveT * Math.PI) * 0.16 + (liftT - dropT) * 0.05;
      const mz = THREE.MathUtils.lerp(-0.18, 0.48, moveT);
      const mrY = THREE.MathUtils.lerp(0.18, -0.22, moveT);

      movingSliceRef.current.position.set(mx, my, mz);
      movingSliceRef.current.rotation.set(0, mrY, 0);
      const wobble = dropT > 0.35 && dropT < 0.99 ? Math.sin(tSec * 18) * 0.025 * (1 - dropT) : 0;
      movingSliceRef.current.rotation.z = wobble;
    }

    if (serverBladeRef.current) {
      serverBladeRef.current.visible = p > 0.66 && p < 0.785;
      const sx = THREE.MathUtils.lerp(0.28, 1.02, moveT) + dropT * 0.58;
      // Rest blade cleanly underneath slice bottom (slice half-height = 0.12)
      const sy = 0.036 + Math.sin(moveT * Math.PI) * 0.16 + (liftT - dropT) * 0.05;
      const sz = THREE.MathUtils.lerp(-0.18, 0.48, moveT);
      serverBladeRef.current.position.set(sx, sy, sz);
      serverBladeRef.current.rotation.set(0, -0.14, 0);
    }
  });

  if (mode === 'cutting-tray') {
    return (
      <group name="junnu-cutting-assembly">
        {/* Steamed whole Junnu loaf awaiting slicing */}
        <group position={[0, 0.155, -0.24]}>
          <mesh geometry={geometries.wholeCake} material={materials.junnuMat} castShadow receiveShadow />
          <mesh position={[0, 0.125, 0]} geometry={geometries.caramelCap} material={materials.caramelCapMat} castShadow />
          {[
            [-0.12, 0.144, 0.05],
            [0.08, 0.144, -0.09],
            [0.14, 0.144, 0.08],
            [-0.04, 0.144, -0.14],
          ].map(([gx, gy, gz], idx) => (
            <mesh key={idx} position={[gx, gy, gz]} scale={[1.4, 0.5, 0.9]} geometry={geometries.garnishFleck} material={materials.garnishMat} />
          ))}
        </group>

        {/* Portion slice lifting & plating smoothly */}
        <group ref={movingSliceRef} position={[0.28, 0.165, -0.18]}>
          <mesh geometry={geometries.heroPiece} material={materials.junnuMat} castShadow receiveShadow />
          <mesh position={[0, 0.115, 0]} scale={[0.28, 0.028, 0.24]}>
            <boxGeometry args={[1, 1, 1]} />
            <primitive object={materials.caramelCapMat} attach="material" />
          </mesh>
          <mesh position={[0.02, 0.132, -0.01]} scale={[1.3, 0.5, 0.9]} geometry={geometries.garnishFleck} material={materials.garnishMat} />
        </group>

        {/* Brass pastry server spatula cleanly beneath the lifted slice */}
        <group ref={serverBladeRef} position={[0.28, 0.036, -0.18]}>
          <mesh geometry={geometries.serverBlade} material={materials.brassServerMat} castShadow />
          <mesh
            position={[0.37, 0.08, 0]}
            rotation={[0, 0, Math.PI * 0.42]}
            geometry={geometries.serverHandle}
            material={materials.brassServerMat}
            castShadow
          />
        </group>
      </group>
    );
  }

  return (
    <group name="junnu-platter-pieces">
      <group position={[-0.18, 0.15, 0.06]} rotation={[0, 0.16, 0]}>
        <mesh geometry={geometries.heroPiece} material={materials.junnuMat} castShadow receiveShadow />
        <mesh position={[0, 0.116, 0]} scale={[0.26, 0.026, 0.22]}>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={materials.caramelCapMat} attach="material" />
        </mesh>
        <mesh position={[0.02, 0.132, 0.02]} scale={[1.3, 0.5, 0.9]} geometry={geometries.garnishFleck} material={materials.garnishMat} />
        <mesh position={[-0.04, 0.132, -0.03]} scale={[1.1, 0.5, 0.8]} geometry={geometries.garnishFleck} material={materials.garnishMat} />
      </group>

      <group position={[0.16, 0.14, 0.12]} rotation={[0, -0.28, 0]}>
        <mesh geometry={geometries.smallPiece} material={materials.junnuMat} castShadow receiveShadow />
        <mesh position={[0, 0.102, 0]} scale={[0.22, 0.025, 0.19]}>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={materials.caramelCapMat} attach="material" />
        </mesh>
        <mesh position={[0.01, 0.118, -0.01]} scale={[1.2, 0.5, 0.8]} geometry={geometries.garnishFleck} material={materials.garnishMat} />
      </group>

      <group position={[-0.02, 0.14, -0.2]} rotation={[0, 0.35, 0]}>
        <mesh geometry={geometries.smallPiece} material={materials.junnuMat} castShadow receiveShadow />
        <mesh position={[0, 0.102, 0]} scale={[0.22, 0.025, 0.19]}>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={materials.caramelCapMat} attach="material" />
        </mesh>
        <mesh position={[-0.02, 0.118, 0.02]} scale={[1.2, 0.5, 0.8]} geometry={geometries.garnishFleck} material={materials.garnishMat} />
      </group>
    </group>
  );
};
