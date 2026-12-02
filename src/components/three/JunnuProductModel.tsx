import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PouchTextures } from './textures';
import type { QualityTier } from './types';
import { getPacketWorldPose, smoothstep } from './scenePose';

/**
 * Sculpts a stand-up foil pouch shell with realistic pillow fullness & heat-sealed perimeter.
 */
function buildStandUpPouchGeometry(
  width: number,
  height: number,
  isFront: boolean,
  cols = 24,
  rows = 32
): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const vNorm = r / rows;
    const vSigned = vNorm * 2 - 1;
    const taper = THREE.MathUtils.lerp(1.03, 0.96, vNorm);
    const y = vSigned * (height * 0.5);

    const sealTop = 1 - smoothstep(0.84, 0.95, vNorm);
    const sealBottom = smoothstep(0.03, 0.14, vNorm);
    const bellyBias = THREE.MathUtils.lerp(1.32, 0.74, vNorm);
    const vProfile = Math.sin(vNorm * Math.PI) * sealTop * sealBottom * bellyBias;

    for (let c = 0; c <= cols; c++) {
      const uNorm = c / cols;
      const uSigned = uNorm * 2 - 1;
      const x = uSigned * (width * 0.5) * taper;

      const sideEdge = 1 - smoothstep(0.76, 0.93, Math.abs(uSigned));
      const uProfile = Math.cos(uSigned * Math.PI * 0.47) * sideEdge;

      const bulge = 0.012 + 0.145 * Math.max(0, uProfile * vProfile);
      const z = isFront ? bulge : -bulge;

      positions.push(x, y, z);
      uvs.push(isFront ? uNorm : 1 - uNorm, vNorm);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * (cols + 1) + c;
      const i10 = i00 + 1;
      const i01 = i00 + (cols + 1);
      const i11 = i01 + 1;

      if (isFront) {
        indices.push(i00, i10, i11, i00, i11, i01);
      } else {
        indices.push(i00, i11, i10, i00, i01, i11);
      }
    }
  }

  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

interface JunnuProductModelProps {
  progress: React.MutableRefObject<number>;
  textures: PouchTextures;
  quality: QualityTier;
}

export const JunnuProductModel: React.FC<JunnuProductModelProps> = ({
  progress,
  textures,
  quality,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const tearStripRef = useRef<THREE.Group>(null);
  const openMouthRef = useRef<THREE.Mesh>(null);
  const isMobile = quality === 'mobile';

  const geometries = useMemo(() => {
    const segU = isMobile ? 16 : 26;
    const segV = isMobile ? 22 : 34;
    const w = 1.24;
    const h = 1.56;
    return {
      front: buildStandUpPouchGeometry(w, h, true, segU, segV),
      back: buildStandUpPouchGeometry(w, h, false, segU, segV),
      sideLeft: new THREE.BoxGeometry(0.024, h * 0.99, 0.022),
      sideRight: new THREE.BoxGeometry(0.024, h * 0.99, 0.022),
      bottomGusset: new THREE.BoxGeometry(w * 0.94, 0.04, 0.14),
      tearStrip: new THREE.BoxGeometry(w * 0.96, 0.10, 0.024),
      openSlit: new THREE.CylinderGeometry(0.08, 0.04, w * 0.72, 16),
    };
  }, [isMobile]);

  const materials = useMemo(() => {
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: textures.frontMap,
      roughnessMap: textures.roughnessMap,
      bumpMap: textures.bumpMap,
      bumpScale: 0.012,
      roughness: 0.34,
      metalness: 0.16,
      clearcoat: 0.62,
      clearcoatRoughness: 0.24,
      reflectivity: 0.85,
    });

    const backMat = new THREE.MeshPhysicalMaterial({
      map: textures.backMap,
      roughnessMap: textures.roughnessMap,
      bumpMap: textures.bumpMap,
      bumpScale: 0.012,
      roughness: 0.3,
      metalness: 0.32,
      clearcoat: 0.5,
      clearcoatRoughness: 0.28,
    });

    const foilEdgeMat = new THREE.MeshStandardMaterial({
      color: '#cfd4d9',
      metalness: 0.85,
      roughness: 0.24,
    });

    const innerMouthMat = new THREE.MeshStandardMaterial({
      color: '#4a4d4e',
      metalness: 0.45,
      roughness: 0.65,
    });

    return { frontMat, backMat, foilEdgeMat, innerMouthMat };
  }, [textures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(({ clock }) => {
    if (!rootRef.current) return;
    const p = progress.current;
    const pose = getPacketWorldPose(p, clock.elapsedTime, isMobile);

    rootRef.current.visible = pose.visible;
    if (!pose.visible) return;

    rootRef.current.position.set(pose.position[0], pose.position[1], pose.position[2]);
    rootRef.current.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);
    rootRef.current.scale.setScalar(pose.scale);

    if (tearStripRef.current) {
      const curl = pose.tearOpen;
      tearStripRef.current.position.set(curl * 0.24, 0.725 + curl * 0.11, -curl * 0.24);
      tearStripRef.current.rotation.set(-curl * 1.45, curl * 0.35, -curl * 0.42);
    }

    if (openMouthRef.current) {
      openMouthRef.current.visible = pose.tearOpen > 0.15;
      openMouthRef.current.scale.set(1, 1, 0.3 + pose.tearOpen * 0.7);
    }
  });

  return (
    <group ref={rootRef} name="kamadhenu-junnu-pouch">
      <mesh geometry={geometries.front} material={materials.frontMat} castShadow receiveShadow />
      <mesh geometry={geometries.back} material={materials.backMat} castShadow receiveShadow />

      <mesh position={[-0.6, 0, 0]} geometry={geometries.sideLeft} material={materials.foilEdgeMat} castShadow />
      <mesh position={[0.6, 0, 0]} geometry={geometries.sideRight} material={materials.foilEdgeMat} castShadow />
      <mesh
        position={[0, -0.765, -0.02]}
        geometry={geometries.bottomGusset}
        material={materials.foilEdgeMat}
        receiveShadow
      />

      <mesh
        ref={openMouthRef}
        position={[0, 0.72, 0]}
        rotation={[0, 0, Math.PI / 2]}
        geometry={geometries.openSlit}
        material={materials.innerMouthMat}
        visible={false}
      />

      <group ref={tearStripRef} position={[0, 0.725, 0]}>
        <mesh geometry={geometries.tearStrip} material={materials.foilEdgeMat} castShadow />
      </group>
    </group>
  );
};
