import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PAN_WORLD, smoothstep } from './scenePose';
import type { QualityTier } from './types';

const STREAM_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uFlow;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    float neckPulse = sin(uv.x * 22.0 - uTime * 19.0) * 0.0028 * uv.x;
    vec3 displaced = position + normal * (neckPulse * uFlow);

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STREAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uFlow;
  uniform float uProgressTrim;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    if (vUv.x > uProgressTrim) discard;

    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);

    vec3 L = normalize(vec3(0.45, 0.85, 0.55));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 82.0);

    float flowStriation = sin(vUv.x * 30.0 - uTime * 22.0) * 0.03;
    vec3 coreMilk = vec3(0.95, 0.93, 0.87);
    vec3 highlight = vec3(0.99, 0.98, 0.94);
    vec3 milkCol = mix(coreMilk, highlight, clamp(fresnel * 0.45 + flowStriation, 0.0, 1.0));
    milkCol += vec3(1.0, 0.98, 0.94) * spec * 0.30;

    float alpha = clamp(uFlow * mix(0.98, 0.88, fresnel), 0.0, 0.98);
    gl_FragColor = vec4(milkCol, alpha);
  }
`;

const CROWN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    float rippleCrest = sin(vUv.x * 37.699 + uTime * 7.5) * 0.5 + 0.5;
    float edgeFade = smoothstep(1.0, 0.35, vUv.y) * smoothstep(0.0, 0.15, vUv.y);
    float alpha = uIntensity * edgeFade * (0.45 + rippleCrest * 0.45);
    if (alpha < 0.02) discard;

    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float spec = pow(max(dot(N, normalize(vec3(0.4, 0.8, 0.5) + V)), 0.0), 48.0);
    vec3 col = vec3(0.99, 0.97, 0.92) + vec3(1.0) * spec * 0.5;
    gl_FragColor = vec4(col, alpha);
  }
`;

const CROWN_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

function buildTaperedStreamGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  radialSegments: number,
  radiusStart: number,
  radiusEnd: number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const r = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(u, 0.72));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = P.x + r * normal.x;
      vertex.y = P.y + r * normal.y;
      vertex.z = P.z + r * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(u, j / radialSegments);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

interface MilkPourEffectProps {
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
  demoTimeRef?: React.MutableRefObject<number>;
}

export const MilkPourEffect: React.FC<MilkPourEffectProps> = ({
  progress,
  quality,
  demoTimeRef,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pitcherRef = useRef<THREE.Group>(null);
  const crownRef = useRef<THREE.Mesh>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const streamMatRef = useRef<THREE.ShaderMaterial>(null);
  const crownMatRef = useRef<THREE.ShaderMaterial>(null);

  const isMobile = quality === 'mobile';
  const dropCount = isMobile ? 14 : 28;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const dropletSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < dropCount; i++) {
      const ang = (i / dropCount) * Math.PI * 2 + (i % 5) * 0.24;
      const rad = 0.08 + (i % 4) * 0.048;
      const speed = 2.0 + (i % 4) * 0.45;
      const phase = (i / dropCount) * 1.1;
      const size = 0.0085 + (i % 3) * 0.0035;
      arr.push({ ang, rad, speed, phase, size });
    }
    return arr;
  }, [dropCount]);

  const geometries = useMemo(() => {
    const pitcherPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.25, 0.07),
      new THREE.Vector2(0.27, 0.24),
      new THREE.Vector2(0.19, 0.43),
      new THREE.Vector2(0.23, 0.56),
      new THREE.Vector2(0.20, 0.56),
      new THREE.Vector2(0.16, 0.42),
    ];
    const pitcherGeom = new THREE.LatheGeometry(pitcherPts, isMobile ? 20 : 30);
    const pitcherHandle = new THREE.TorusGeometry(0.16, 0.022, 10, 18, Math.PI * 1.15);

    // Stream starts right at tilted pitcher lip (around PAN_WORLD.x + 0.52, 0.60) and arcs cleanly into pan center
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(PAN_WORLD.x + 0.50, 0.62, 0.02),
      new THREE.Vector3(PAN_WORLD.x + 0.16, 0.28, 0.02),
      new THREE.Vector3(PAN_WORLD.x + 0.02, -0.37, 0.0)
    );
    const streamGeom = buildTaperedStreamGeometry(
      curve,
      isMobile ? 18 : 28,
      isMobile ? 10 : 14,
      0.042,
      0.021
    );

    const crownPts = [
      new THREE.Vector2(0.05, 0.0),
      new THREE.Vector2(0.10, 0.03),
      new THREE.Vector2(0.15, 0.085),
      new THREE.Vector2(0.175, 0.12),
    ];
    const crownGeom = new THREE.LatheGeometry(crownPts, isMobile ? 18 : 26);
    const dropGeom = new THREE.SphereGeometry(1, 6, 6);

    return { pitcherGeom, pitcherHandle, streamGeom, crownGeom, dropGeom };
  }, [isMobile]);

  const materials = useMemo(() => {
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#e8eaed',
      metalness: 0.9,
      roughness: 0.16,
    });
    const brassBandMat = new THREE.MeshStandardMaterial({
      color: '#cfa152',
      metalness: 0.88,
      roughness: 0.22,
    });
    const dropletMat = new THREE.MeshPhysicalMaterial({
      color: '#fffdf5',
      roughness: 0.1,
      metalness: 0,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.9,
    });

    return { steelMat, brassBandMat, dropletMat };
  }, []);

  const streamUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFlow: { value: 0 },
      uProgressTrim: { value: 1 },
    }),
    []
  );

  const crownUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0 },
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const p = progress.current;
    const tSec = demoTimeRef ? demoTimeRef.current : clock.elapsedTime;

    // Beat 4B: Milk pitcher enters smoothly (0.405..0.435) and pours (0.42..0.495) then exits (0.485..0.52)
    const enterT = smoothstep(0.402, 0.432, p);
    const exitT = smoothstep(0.488, 0.522, p);
    const active = p > 0.398 && p < 0.525;

    groupRef.current.visible = active;
    if (!active) return;

    if (pitcherRef.current) {
      const px = THREE.MathUtils.lerp(PAN_WORLD.x + 1.78, PAN_WORLD.x + 0.74, enterT) + exitT * 1.15;
      const py = THREE.MathUtils.lerp(0.84, 0.60, enterT) + exitT * 0.42;
      const tilt = THREE.MathUtils.lerp(0.1, 0.96, smoothstep(0.415, 0.445, p)) * (1 - exitT);

      pitcherRef.current.position.set(px, py, 0.02);
      pitcherRef.current.rotation.set(0, 0, tilt);
    }

    const pourStrength = smoothstep(0.42, 0.445, p) * (1 - smoothstep(0.478, 0.502, p));
    const extendDown = smoothstep(0.418, 0.44, p);

    if (streamMatRef.current) {
      streamMatRef.current.uniforms.uTime.value = tSec;
      streamMatRef.current.uniforms.uFlow.value = pourStrength;
      streamMatRef.current.uniforms.uProgressTrim.value = extendDown;
    }

    const impactY = THREE.MathUtils.lerp(-0.48, -0.34, smoothstep(0.42, 0.50, p));

    if (crownRef.current && crownMatRef.current) {
      crownRef.current.visible = pourStrength > 0.06;
      crownRef.current.position.set(PAN_WORLD.x + 0.02, impactY - 0.015, 0);
      const pulse = 0.92 + Math.sin(tSec * 11.0) * 0.12;
      crownRef.current.scale.set(pulse * pourStrength, 0.8 + pourStrength * 0.3, pulse * pourStrength);
      crownMatRef.current.uniforms.uTime.value = tSec;
      crownMatRef.current.uniforms.uIntensity.value = pourStrength;
    }

    if (dropletsRef.current) {
      dropletsRef.current.visible = pourStrength > 0.08;
      if (dropletsRef.current.visible) {
        for (let i = 0; i < dropCount; i++) {
          const s = dropletSeeds[i];
          const life = (tSec * s.speed + s.phase) % 1;
          const arcY = Math.sin(life * Math.PI) * 0.21 * pourStrength;
          const rad = (0.045 + life * s.rad * 1.9) * pourStrength;
          const sx = PAN_WORLD.x + 0.02 + Math.cos(s.ang) * rad;
          const sz = Math.sin(s.ang) * rad;
          const scale = s.size * (1 - life * 0.5) * pourStrength;

          dummy.position.set(sx, impactY + arcY, sz);
          dummy.rotation.set(Math.sin(s.ang) * 0.45, -s.ang, -Math.cos(s.ang) * 0.45);
          dummy.scale.set(scale, scale * 2.1, scale);
          dummy.updateMatrix();
          dropletsRef.current.setMatrixAt(i, dummy.matrix);
        }
        dropletsRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group ref={groupRef} name="milk-pour-assembly" visible={false}>
      <group ref={pitcherRef}>
        <mesh position={[0, -0.25, 0]} geometry={geometries.pitcherGeom} material={materials.steelMat} castShadow />
        <mesh
          position={[0.25, 0.02, 0]}
          rotation={[0, 0, -Math.PI * 0.5]}
          geometry={geometries.pitcherHandle}
          material={materials.brassBandMat}
        />
      </group>

      <mesh geometry={geometries.streamGeom}>
        <shaderMaterial
          ref={streamMatRef}
          vertexShader={STREAM_VERT}
          fragmentShader={STREAM_FRAG}
          transparent
          uniforms={streamUniforms}
        />
      </mesh>

      <mesh ref={crownRef} geometry={geometries.crownGeom} visible={false}>
        <shaderMaterial
          ref={crownMatRef}
          vertexShader={CROWN_VERT}
          fragmentShader={CROWN_FRAG}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
          uniforms={crownUniforms}
        />
      </mesh>

      <instancedMesh
        ref={dropletsRef}
        args={[geometries.dropGeom, materials.dropletMat, dropCount]}
        frustumCulled={false}
      />
    </group>
  );
};
