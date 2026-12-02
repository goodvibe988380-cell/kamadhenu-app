import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PouchTextures } from './textures';
import type { QualityTier } from './types';
import { getPacketWorldPose, smoothstep } from './scenePose';

const LABEL_U_MAX = 0.84;
const LABEL_V_MIN = 0.065;
const LABEL_V_MAX = 0.895;

const BACK_U_MAX = 0.76;
const BACK_V_MIN = 0.14;
const BACK_V_MAX = 0.82;

function buildHorizontalNodes(interiorCount: number): number[] {
  const nodes: number[] = [-1.0, -0.96, -0.9, -LABEL_U_MAX];
  for (let i = 1; i < interiorCount; i++) {
    nodes.push(THREE.MathUtils.lerp(-LABEL_U_MAX, LABEL_U_MAX, i / interiorCount));
  }
  nodes.push(LABEL_U_MAX, 0.9, 0.96, 1.0);
  return nodes;
}

function buildVerticalNodes(interiorCount: number): number[] {
  const nodes: number[] = [0.0, 0.022, 0.044, LABEL_V_MIN];
  for (let i = 1; i < interiorCount; i++) {
    nodes.push(THREE.MathUtils.lerp(LABEL_V_MIN, LABEL_V_MAX, i / interiorCount));
  }
  nodes.push(LABEL_V_MAX, 0.915, 0.955, 1.0);
  return nodes;
}

/**
 * Watertight 3D stand-up doypack geometry:
 * - Material 0: Brushed silver metallized foil perimeter fins, crimped top/bottom seals, tear notches, W-gusset base & back
 * - Material 1: Front curved printed Kamadhenu label panel (seamlessly integrated on curved pouch belly)
 * - Material 2: Back label inset panel
 */
function buildDoypackGeometry(
  width: number,
  height: number,
  interiorCols: number,
  interiorRows: number,
  topLimitV = 1.0
): THREE.BufferGeometry {
  const uNodes = buildHorizontalNodes(interiorCols);
  const vNodes = buildVerticalNodes(interiorRows).filter((v) => v <= topLimitV + 0.0001);
  const cols = uNodes.length;
  const ringCols = cols * 2; // Front (0..cols-1) + Back (cols..2*cols-1)
  const rows = vNodes.length;

  const positions: number[] = [];
  const uvs: number[] = [];

  const getZHalfThickness = (uAbs: number, v: number, isFront: boolean): number => {
    // 3.5mm flexible foil seal fins on outer 10% left/right edges
    const finFlat = 1 - smoothstep(0.76, 0.91, uAbs);
    const uDome = Math.cos(Math.min(uAbs / 0.92, 1.0) * Math.PI * 0.5);

    // Top heat-seal pinches flat above v = 0.895
    const topPinch = 1 - smoothstep(0.84, 0.925, v);
    // Stand-up pouch expands smoothly toward plump bottom gusset (v ≈ 0.25) then curves under base
    const bottomCurve = smoothstep(0.0, 0.075, v);
    const gussetPlump = THREE.MathUtils.lerp(1.38, 0.72, Math.pow(v, 0.85));

    const sealHalf = 0.0052;
    const bodyBelly = 0.175 * Math.pow(Math.max(0, uDome), 0.78) * finFlat * topPinch * bottomCurve * gussetPlump;

    // Subtle realistic corner tension wrinkles (kept out of central logo zone)
    const cornerZone =
      smoothstep(0.56, 0.9, uAbs) * (smoothstep(0.72, 0.92, v) + (1 - smoothstep(0.05, 0.26, v)));
    const phaseSign = isFront ? 1 : -1;
    const foldWave =
      Math.sin(uAbs * 19.0 + v * 15.0 * phaseSign) * 0.0055 * cornerZone * finFlat * bottomCurve;

    return sealHalf + bodyBelly + foldWave;
  };

  const evalPoint = (uSigned: number, v: number, isFront: boolean): [number, number, number] => {
    const uAbs = Math.abs(uSigned);
    // Subtle natural stand-up pouch width profile: slim shoulder, fuller lower belly, rounded outer corners
    const widthProfile = 1.0 + Math.sin(v * Math.PI) * 0.025 - smoothstep(0.82, 1.0, v) * 0.03;
    // Indent subtle V-tear notch on outer edge around v = 0.915
    const notch = Math.exp(-Math.pow((v - 0.915) / 0.015, 2)) * smoothstep(0.94, 1.0, uAbs) * 0.035;
    // Smooth corner chamfer rounding
    const topRound = smoothstep(0.95, 1.0, v) * smoothstep(0.92, 1.0, uAbs) * 0.018;
    const botRound = (1 - smoothstep(0.0, 0.05, v)) * smoothstep(0.92, 1.0, uAbs) * 0.022;

    const x = uSigned * (width * 0.5) * widthProfile - Math.sign(uSigned) * (notch + topRound + botRound);
    const y = (v - 0.5) * height;
    const zMag = getZHalfThickness(uAbs, v, isFront);
    return [x, y, isFront ? zMag : -zMag];
  };

  for (let r = 0; r < rows; r++) {
    const v = vNodes[r];

    // Front half left -> right (u: -1 -> +1)
    for (let c = 0; c < cols; c++) {
      const u = uNodes[c];
      const [x, y, z] = evalPoint(u, v, true);
      positions.push(x, y, z);

      const uMapped = THREE.MathUtils.clamp((u + LABEL_U_MAX) / (LABEL_U_MAX * 2), 0, 1);
      const vMapped = THREE.MathUtils.clamp((v - LABEL_V_MIN) / (LABEL_V_MAX - LABEL_V_MIN), 0, 1);
      uvs.push(uMapped, vMapped);
    }

    // Back half right -> left (u: +1 -> -1) forming seamless closed loop
    for (let c = 0; c < cols; c++) {
      const u = uNodes[cols - 1 - c];
      const [x, y, z] = evalPoint(u, v, false);
      positions.push(x, y, z);

      const uMapped = THREE.MathUtils.clamp((u + BACK_U_MAX) / (BACK_U_MAX * 2), 0, 1);
      const vMapped = THREE.MathUtils.clamp((v - BACK_V_MIN) / (BACK_V_MAX - BACK_V_MIN), 0, 1);
      uvs.push(1 - uMapped, vMapped);
    }
  }

  // Build quad index groups cleanly partitioned by material (0 = foil, 1 = front label, 2 = back label)
  const foilIndices: number[] = [];
  const frontLabelIndices: number[] = [];
  const backLabelIndices: number[] = [];

  for (let r = 0; r < rows - 1; r++) {
    const vMid = (vNodes[r] + vNodes[r + 1]) * 0.5;
    for (let c = 0; c < ringCols; c++) {
      const nextC = (c + 1) % ringCols;
      const i00 = r * ringCols + c;
      const i10 = r * ringCols + nextC;
      const i01 = (r + 1) * ringCols + c;
      const i11 = (r + 1) * ringCols + nextC;

      let targetBucket = foilIndices;

      if (c < cols - 1) {
        const uMid = (uNodes[c] + uNodes[c + 1]) * 0.5;
        if (Math.abs(uMid) <= LABEL_U_MAX - 0.001 && vMid >= LABEL_V_MIN && vMid <= LABEL_V_MAX) {
          targetBucket = frontLabelIndices;
        }
      } else if (c >= cols && c < ringCols - 1) {
        const bIdx = c - cols;
        const uMid = (uNodes[cols - 1 - bIdx] + uNodes[cols - 2 - bIdx]) * 0.5;
        if (Math.abs(uMid) <= BACK_U_MAX - 0.001 && vMid >= BACK_V_MIN && vMid <= BACK_V_MAX) {
          targetBucket = backLabelIndices;
        }
      }

      targetBucket.push(i00, i10, i11, i00, i11, i01);
    }
  }

  // Close top rim seam & bottom W-gusset recessed stand-up base cleanly
  const topCenterIdx = positions.length / 3;
  positions.push(0, (topLimitV - 0.5) * height, 0);
  uvs.push(0.5, 1);
  const topRowBase = (rows - 1) * ringCols;
  for (let c = 0; c < ringCols; c++) {
    const nextC = (c + 1) % ringCols;
    foilIndices.push(topRowBase + c, topRowBase + nextC, topCenterIdx);
  }

  // Bottom gusset slightly tucked upward (v ≈ 0.032) like a genuine stand-up doypack
  const botCenterIdx = positions.length / 3;
  positions.push(0, -0.5 * height + 0.045, 0);
  uvs.push(0.5, 0);
  for (let c = 0; c < ringCols; c++) {
    const nextC = (c + 1) % ringCols;
    foilIndices.push(nextC, c, botCenterIdx);
  }

  const allIndices = [...foilIndices, ...frontLabelIndices, ...backLabelIndices];
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(allIndices);

  let offset = 0;
  geom.addGroup(offset, foilIndices.length, 0);
  offset += foilIndices.length;
  geom.addGroup(offset, frontLabelIndices.length, 1);
  offset += frontLabelIndices.length;
  geom.addGroup(offset, backLabelIndices.length, 2);

  geom.computeVertexNormals();
  return geom;
}

/**
 * Sculpts the removable top perforated heat-seal foil strip matching exact top curve.
 */
function buildTopTearStripGeometry(width: number, height: number, cols = 20): THREE.BufferGeometry {
  const stripH = height * 0.095;
  const geom = new THREE.BoxGeometry(width * 0.94, stripH, 0.012, cols, 2, 1);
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
  const openThroatRef = useRef<THREE.Mesh>(null);
  const isMobile = quality === 'mobile';

  const geometries = useMemo(() => {
    const segU = isMobile ? 12 : 20;
    const segV = isMobile ? 18 : 28;
    const w = 1.16;
    const h = 1.54;
    return {
      // Main sealed pouch body stops cleanly at tear-line v = 0.905 when strip opens; rest completes silhouette
      pouchBody: buildDoypackGeometry(w, h, segU, segV, 0.915),
      tearStrip: buildTopTearStripGeometry(w, h, segU),
      openThroat: new THREE.CylinderGeometry(0.068, 0.036, w * 0.72, 16),
    };
  }, [isMobile]);

  const materials = useMemo(() => {
    // Material 0: Realistic brushed silver metallized foil shell & crimped heat seals
    const silverFoilMat = new THREE.MeshPhysicalMaterial({
      map: textures.foilColorMap,
      roughnessMap: textures.foilRoughnessMap,
      bumpMap: textures.foilBumpMap,
      bumpScale: 0.006,
      color: '#c4cad2',
      metalness: 0.72,
      roughness: 0.25,
      clearcoat: 0.52,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.15,
    });

    // Material 1: Crisp unblurred printed front laminated film panel (true sRGB color, zero grey backing)
    const frontLabelMat = new THREE.MeshPhysicalMaterial({
      map: textures.frontLabelMap,
      roughness: 0.28,
      metalness: 0.03,
      clearcoat: 0.64,
      clearcoatRoughness: 0.18,
      reflectivity: 0.65,
      envMapIntensity: 0.75,
    });

    // Material 2: Back printed panel
    const backLabelMat = new THREE.MeshPhysicalMaterial({
      map: textures.backLabelMap,
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    });

    const innerThroatMat = new THREE.MeshStandardMaterial({
      color: '#d4d8dd',
      metalness: 0.65,
      roughness: 0.4,
    });

    return { silverFoilMat, frontLabelMat, backLabelMat, innerThroatMat };
  }, [textures]);

  const pouchMaterialArray = useMemo(
    () => [materials.silverFoilMat, materials.frontLabelMat, materials.backLabelMat],
    [materials]
  );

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
      const retract = smoothstep(0.28, 0.72, curl);
      tearStripRef.current.visible = retract < 0.96;
      tearStripRef.current.position.set(curl * 0.08, 0.708 + curl * 0.04, -curl * 0.10);
      tearStripRef.current.rotation.set(-curl * 1.15, curl * 0.2, -curl * 0.25);
      tearStripRef.current.scale.set(1 - retract * 0.85, 1 - retract * 0.6, 1);
    }

    if (openThroatRef.current) {
      openThroatRef.current.visible = pose.tearOpen > 0.12;
      openThroatRef.current.scale.set(1, 1, 0.28 + pose.tearOpen * 0.72);
    }
  });

  return (
    <group ref={rootRef} name="kamadhenu-junnu-pouch">
      {/* Continuous sculpted flexible stand-up doypack mesh */}
      <mesh
        geometry={geometries.pouchBody}
        material={pouchMaterialArray}
        castShadow
        receiveShadow
      />

      {/* Hollow foil throat mouth revealed when top strip tears open in Scene 03 */}
      <mesh
        ref={openThroatRef}
        position={[0, 0.65, 0]}
        rotation={[0, 0, Math.PI / 2]}
        geometry={geometries.openThroat}
        material={materials.innerThroatMat}
        visible={false}
      />

      {/* Perforated top crimped foil heat-seal strip */}
      <group ref={tearStripRef} position={[0, 0.708, 0]}>
        <mesh geometry={geometries.tearStrip} material={materials.silverFoilMat} castShadow receiveShadow />
      </group>
    </group>
  );
};
