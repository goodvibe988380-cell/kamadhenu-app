import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SurfaceTextureSet } from './textures';
import type { QualityTier } from './types';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface KitchenEnvironmentProps {
  progress: React.MutableRefObject<number>;
  woodTextures: SurfaceTextureSet;
  tileTextures: SurfaceTextureSet;
  quality: QualityTier;
}

export const KitchenEnvironment: React.FC<KitchenEnvironmentProps> = ({
  progress,
  woodTextures,
  tileTextures,
  quality,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const isMobile = quality === 'mobile';
  const segs = isMobile ? 20 : 32;

  const geometries = useMemo(() => {
    const lotaPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.14, 0),
      new THREE.Vector2(0.22, 0.11),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.15, 0.36),
      new THREE.Vector2(0.19, 0.43),
      new THREE.Vector2(0.16, 0.43),
      new THREE.Vector2(0.12, 0.35),
    ];

    return {
      counterTop: new THREE.BoxGeometry(12.5, 0.24, 4.8),
      counterTrim: new THREE.BoxGeometry(12.52, 0.045, 4.82),
      backsplashWall: new THREE.BoxGeometry(12.5, 5.4, 0.16),
      shelfPlank: new THREE.BoxGeometry(2.6, 0.08, 0.48),
      spiceBoxBody: new THREE.CylinderGeometry(0.25, 0.23, 0.17, segs),
      spiceBoxLid: new THREE.CylinderGeometry(0.26, 0.26, 0.04, segs),
      lotaVessel: new THREE.LatheGeometry(lotaPts, segs),
      woodenMortar: new THREE.CylinderGeometry(0.14, 0.10, 0.22, segs),
      pestle: new THREE.CylinderGeometry(0.03, 0.024, 0.34, 14),
      coasterDisc: new THREE.CylinderGeometry(0.32, 0.34, 0.026, segs),
      prepBowl: new THREE.CylinderGeometry(0.16, 0.11, 0.10, segs),
      jaggeryCube: new THREE.DodecahedronGeometry(0.095, 0),
    };
  }, [segs]);

  const materials = useMemo(() => {
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTextures.map,
      bumpMap: woodTextures.bumpMap,
      bumpScale: 0.015,
      color: '#6b4528',
      roughness: 0.52,
      metalness: 0.04,
    });

    const tileMat = new THREE.MeshStandardMaterial({
      map: tileTextures.map,
      bumpMap: tileTextures.bumpMap,
      bumpScale: 0.01,
      color: '#e5d8c2',
      roughness: 0.54,
      metalness: 0.02,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#cfa152',
      metalness: 0.86,
      roughness: 0.22,
    });

    const darkTeakMat = new THREE.MeshStandardMaterial({
      color: '#52341f',
      roughness: 0.62,
      metalness: 0.02,
    });

    const terracottaMat = new THREE.MeshStandardMaterial({
      color: '#82563a',
      roughness: 0.76,
      metalness: 0.04,
    });

    const jaggeryMat = new THREE.MeshStandardMaterial({
      color: '#8a5321',
      roughness: 0.68,
      metalness: 0.02,
    });

    return { woodMat, tileMat, brassMat, darkTeakMat, terracottaMat, jaggeryMat };
  }, [woodTextures, tileTextures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(() => {
    if (!groupRef.current) return;
    const p = progress.current;
    const visible = p > 0.105 && p < 0.805;
    groupRef.current.visible = visible;
    if (!visible) return;

    const enterT = smoothstep(0.11, 0.20, p);
    const exitT = smoothstep(0.75, 0.805, p);

    const slideY = THREE.MathUtils.lerp(-2.1, 0, enterT) - exitT * 1.4;
    groupRef.current.position.set(0, slideY, 0);
  });

  return (
    <group ref={groupRef} name="indian-kitchen-environment" visible={false}>
      {/* Honed teak countertop surface (top rests at y = -0.82) */}
      <mesh position={[0, -0.94, -0.45]} geometry={geometries.counterTop} material={materials.woodMat} receiveShadow />
      <mesh position={[0, -0.835, -0.45]} geometry={geometries.counterTrim} material={materials.brassMat} />

      {/* Warm artisanal ceramic kitchen backsplash wall */}
      <mesh position={[0, 1.75, -2.55]} geometry={geometries.backsplashWall} material={materials.tileMat} receiveShadow />

      {/* Traditional wall shelf tucked neatly on upper-right background, clear of left HUD text */}
      <mesh position={[1.85, 1.52, -2.2]} geometry={geometries.shelfPlank} material={materials.darkTeakMat} receiveShadow />
      <mesh position={[2.25, 1.56, -2.16]} geometry={geometries.lotaVessel} material={materials.brassMat} />

      {/* Traditional brass masala dabba / spice vessel on counter back-right */}
      <group position={[2.28, -0.735, -1.08]}>
        <mesh geometry={geometries.spiceBoxBody} material={materials.brassMat} castShadow receiveShadow />
        <mesh position={[0, 0.095, 0]} geometry={geometries.spiceBoxLid} material={materials.brassMat} castShadow />
      </group>

      {/* Hand-turned wooden mortar & pestle accent on back-center-left behind pan */}
      <group position={[-0.78, -0.71, -1.32]}>
        <mesh geometry={geometries.woodenMortar} material={materials.darkTeakMat} castShadow receiveShadow />
        <mesh
          position={[0.04, 0.12, 0.02]}
          rotation={[0.2, 0.1, -0.35]}
          geometry={geometries.pestle}
          material={materials.darkTeakMat}
          castShadow
        />
      </group>

      {/* Turned terracotta coaster & brass jaggery/cardamom bowl at counter right */}
      <group position={[1.92, -0.805, -0.48]}>
        <mesh geometry={geometries.coasterDisc} material={materials.terracottaMat} receiveShadow castShadow />
        <mesh position={[0, 0.06, 0]} geometry={geometries.prepBowl} material={materials.brassMat} castShadow receiveShadow />
        <mesh position={[0, 0.12, 0]} rotation={[0.3, 0.5, 0.2]} geometry={geometries.jaggeryCube} material={materials.jaggeryMat} castShadow />
      </group>
    </group>
  );
};
