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
  const ringCols = cols * 2;
  const rows = vNodes.length;

  const positions: number[] = [];
  const uvs: number[] = [];

  const getZHalfThickness = (uAbs: number, v: number, isFront: boolean): number => {
    const finFlat = 1 - smoothstep(0.76, 0.91, uAbs);
    const uDome = Math.cos(Math.min(uAbs / 0.92, 1.0) * Math.PI * 0.5);

    const topPinch = 1 - smoothstep(0.84, 0.925, v);
    const bottomCurve = smoothstep(0.0, 0.075, v);
    const gussetPlump = THREE.MathUtils.lerp(1.38, 0.72, Math.pow(v, 0.85));

    const sealHalf = 0.0052;
    const bodyBelly = 0.175 * Math.pow(Math.max(0, uDome), 0.78) * finFlat * topPinch * bottomCurve * gussetPlump;

    const cornerZone =
      smoothstep(0.56, 0.9, uAbs) * (smoothstep(0.72, 0.92, v) + (1 - smoothstep(0.05, 0.26, v)));
    const phaseSign = isFront ? 1 : -1;
    const foldWave =
      Math.sin(uAbs * 19.0 + v * 15.0 * phaseSign) * 0.0055 * cornerZone * finFlat * bottomCurve;

    return sealHalf + bodyBelly + foldWave;
  };

  const evalPoint = (uSigned: number, v: number, isFront: boolean): [number, number, number] => {
    const uAbs = Math.abs(uSigned);
    const widthProfile = 1.0 + Math.sin(v * Math.PI) * 0.025 - smoothstep(0.82, 1.0, v) * 0.03;
    const notch = Math.exp(-Math.pow((v - 0.915) / 0.015, 2)) * smoothstep(0.94, 1.0, uAbs) * 0.035;
    const topRound = smoothstep(0.95, 1.0, v) * smoothstep(0.92, 1.0, uAbs) * 0.018;
    const botRound = (1 - smoothstep(0.0, 0.05, v)) * smoothstep(0.92, 1.0, uAbs) * 0.022;

    const x = uSigned * (width * 0.5) * widthProfile - Math.sign(uSigned) * (notch + topRound + botRound);
    const y = (v - 0.5) * height;
    const zMag = getZHalfThickness(uAbs, v, isFront);
    return [x, y, isFront ? zMag : -zMag];
  };

  for (let r = 0; r < rows; r++) {
    const v = vNodes[r];

    for (let c = 0; c < cols; c++) {
      const u = uNodes[c];
      const [x, y, z] = evalPoint(u, v, true);
      positions.push(x, y, z);

      const uMapped = THREE.MathUtils.clamp((u + LABEL_U_MAX) / (LABEL_U_MAX * 2), 0, 1);
      const vMapped = THREE.MathUtils.clamp((v - LABEL_V_MIN) / (LABEL_V_MAX - LABEL_V_MIN), 0, 1);
      uvs.push(uMapped, vMapped);
    }

    for (let c = 0; c < cols; c++) {
      const u = uNodes[cols - 1 - c];
      const [x, y, z] = evalPoint(u, v, false);
      positions.push(x, y, z);

      const uMapped = THREE.MathUtils.clamp((u + BACK_U_MAX) / (BACK_U_MAX * 2), 0, 1);
      const vMapped = THREE.MathUtils.clamp((v - BACK_V_MIN) / (BACK_V_MAX - BACK_V_MIN), 0, 1);
      uvs.push(1 - uMapped, vMapped);
    }
  }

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

  const topCenterIdx = positions.length / 3;
  positions.push(0, (topLimitV - 0.5) * height, 0);
  uvs.push(0.5, 1);
  const topRowBase = (rows - 1) * ringCols;
  for (let c = 0; c < ringCols; c++) {
    const nextC = (c + 1) % ringCols;
    foilIndices.push(topRowBase + c, topRowBase + nextC, topCenterIdx);
  }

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

function buildTopTearStripGeometry(width: number, height: number, cols = 20): THREE.BufferGeometry {
  const stripH = height * 0.095;
  const geom = new THREE.BoxGeometry(width * 0.94, stripH, 0.013, cols, 2, 1);
  return geom;
}

interface JunnuProductModelProps {
  progress: React.MutableRefObject<number>;
  textures: PouchTextures;
  quality: QualityTier;
  demoTimeRef?: React.MutableRefObject<number>;
}

export const JunnuProductModel: React.FC<JunnuProductModelProps> = ({
  progress,
  textures,
  quality,
  demoTimeRef,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const tearStripRef = useRef<THREE.Group>(null);
  const openThroatRef = useRef<THREE.Mesh>(null);
  const innerPowderRef = useRef<THREE.Mesh>(null);
  const tearGlintRef = useRef<THREE.Mesh>(null);
  const tearGlintMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const isMobile = quality === 'mobile';

  const geometries = useMemo(() => {
    const segU = isMobile ? 10 : 16;
    const segV = isMobile ? 14 : 22;
    const w = 1.16;
    const h = 1.54;
    return {
      pouchBody: buildDoypackGeometry(w, h, segU, segV, 0.915),
      tearStrip: buildTopTearStripGeometry(w, h, segU),
      openThroat: new THREE.CylinderGeometry(0.052, 0.028, w * 0.68, 16),
      innerPowder: new THREE.SphereGeometry(0.068, 16, 12),
      tearGlint: new THREE.BoxGeometry(w * 0.92, 0.018, 0.022),
    };
  }, [isMobile]);

  const materials = useMemo(() => {
    // Gleaming brushed silver metallized foil shell & crimped heat seals
    const silverFoilMat = new THREE.MeshPhysicalMaterial({
      map: textures.foilColorMap,
      roughnessMap: textures.foilRoughnessMap,
      bumpMap: textures.foilBumpMap,
      bumpScale: 0.005,
      color: '#cfd6de',
      metalness: 0.72,
      roughness: 0.26,
      clearcoat: 0.28,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.72,
    });

    // Natural-lit crisp front printed laminated panel
    const frontLabelMat = new THREE.MeshPhysicalMaterial({
      map: textures.frontLabelMap,
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36,
      reflectivity: 0.38,
      envMapIntensity: 0.26,
    });

    const backLabelMat = new THREE.MeshPhysicalMaterial({
      map: textures.backLabelMap,
      roughness: 0.46,
      metalness: 0.04,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.28,
    });

    const innerThroatMat = new THREE.MeshStandardMaterial({
      color: '#6e7680',
      metalness: 0.65,
      roughness: 0.38,
      side: THREE.DoubleSide,
    });

    const innerPowderMat = new THREE.MeshStandardMaterial({
      color: '#f5e4b8',
      roughness: 0.9,
      metalness: 0.0,
    });

    return {
      silverFoilMat,
      frontLabelMat,
      backLabelMat,
      innerThroatMat,
      innerPowderMat,
    };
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
    const tSec = demoTimeRef ? demoTimeRef.current : clock.elapsedTime;
    const pose = getPacketWorldPose(p, tSec, isMobile);

    rootRef.current.visible = pose.visible;
    if (!pose.visible) return;

    rootRef.current.position.set(pose.position[0], pose.position[1], pose.position[2]);
    rootRef.current.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);
    rootRef.current.scale.setScalar(pose.scale);

    // Tear-strip unzip & peel animation (curls up & right as it tears open cleanly in Beat 3)
    if (tearStripRef.current) {
      const curl = pose.tearOpen;
      const peelAway = smoothstep(0.35, 0.96, curl);
      tearStripRef.current.visible = peelAway < 0.98;
      tearStripRef.current.position.set(
        peelAway * 0.46,
        0.708 + Math.sin(curl * Math.PI * 0.75) * 0.14 + peelAway * 0.22,
        0.04 - curl * 0.10
      );
      tearStripRef.current.rotation.set(
        -curl * 0.62,
        curl * 0.25,
        -curl * 0.42
      );
      tearStripRef.current.scale.set(
        1 - peelAway * 0.48,
        1 - peelAway * 0.25,
        1
      );
    }

    // Brief warm gold highlight glint along perforated tear notch as opening begins
    if (tearGlintRef.current) {
      const glintPhase = smoothstep(0.208, 0.235, p) * (1 - smoothstep(0.255, 0.285, p));
      tearGlintRef.current.visible = glintPhase > 0.01;
      if (tearGlintMatRef.current) {
        tearGlintMatRef.current.opacity = glintPhase * 0.72;
      }
      const sweep = smoothstep(0.208, 0.275, p);
      tearGlintRef.current.scale.set(Math.max(0.05, sweep), 1, 1);
      tearGlintRef.current.position.set(-0.52 + sweep * 0.52, 0.642, 0.02);
    }

    if (openThroatRef.current) {
      openThroatRef.current.visible = pose.tearOpen > 0.12;
      openThroatRef.current.scale.set(1, 1, 0.26 + pose.tearOpen * 0.74);
    }

    if (innerPowderRef.current) {
      innerPowderRef.current.visible = pose.tearOpen > 0.2;
      const fillOpen = smoothstep(0.24, 0.65, pose.tearOpen);
      innerPowderRef.current.scale.set(4.5 * fillOpen, 0.52, 0.68 * fillOpen);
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

      {/* Hollow foil throat mouth revealed when top strip tears open */}
      <mesh
        ref={openThroatRef}
        position={[0, 0.646, 0]}
        rotation={[0, 0, Math.PI / 2]}
        geometry={geometries.openThroat}
        material={materials.innerThroatMat}
        visible={false}
      />

      {/* Creamy golden-ivory colostrum powder visible inside the freshly opened pouch */}
      <mesh
        ref={innerPowderRef}
        position={[0, 0.642, 0]}
        geometry={geometries.innerPowder}
        material={materials.innerPowderMat}
        visible={false}
      />

      {/* Golden tear-notch glint guiding the viewer's eye to the opening seam */}
      <mesh
        ref={tearGlintRef}
        position={[0, 0.642, 0.02]}
        geometry={geometries.tearGlint}
        visible={false}
      >
        <meshBasicMaterial ref={tearGlintMatRef} color="#ffdf88" transparent opacity={0} />
      </mesh>

      {/* Perforated top crimped foil heat-seal strip */}
      <group ref={tearStripRef} position={[0, 0.708, 0]}>
        <mesh geometry={geometries.tearStrip} material={materials.silverFoilMat} castShadow receiveShadow />
      </group>
    </group>
  );
};
