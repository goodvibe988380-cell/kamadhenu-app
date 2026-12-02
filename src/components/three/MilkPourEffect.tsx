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
    // Gentle laminar thinning down into pan without twisting normal geometry
    float taper = mix(1.0, 0.72, uv.x);
    float microWave = sin(uv.x * 20.0 - uTime * 15.0) * 0.0035 * uv.x;
    vec3 displaced = position + normal * ((microWave + (taper - 1.0) * 0.012) * uFlow);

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
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.5);

    vec3 L = normalize(vec3(0.5, 0.8, 0.6));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 64.0);

    float rib = sin(vUv.x * 26.0 - uTime * 18.0) * 0.04;
    vec3 milkCol = mix(vec3(0.98, 0.96, 0.89), vec3(1.0, 1.0, 0.98), fresnel * 0.6 + rib);
    milkCol += vec3(1.0) * spec * 0.55;

    float alpha = clamp(uFlow * 0.96, 0.0, 0.96);
    gl_FragColor = vec4(milkCol, alpha);
  }
`;

interface MilkPourEffectProps {
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
}

export const MilkPourEffect: React.FC<MilkPourEffectProps> = ({ progress, quality }) => {
  const groupRef = useRef<THREE.Group>(null);
  const pitcherRef = useRef<THREE.Group>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const streamMatRef = useRef<THREE.ShaderMaterial>(null);

  const isMobile = quality === 'mobile';
  const dropCount = isMobile ? 12 : 28;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const dropletSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < dropCount; i++) {
      const ang = (i / dropCount) * Math.PI * 2 + (i % 3) * 0.35;
      const rad = 0.09 + (i % 5) * 0.055;
      const speed = 1.6 + (i % 4) * 0.45;
      const phase = (i / dropCount) * 1.3;
      const size = 0.018 + (i % 3) * 0.009;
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
    const pitcherGeom = new THREE.LatheGeometry(pitcherPts, isMobile ? 20 : 36);
    const pitcherHandle = new THREE.TorusGeometry(0.16, 0.022, 10, 20, Math.PI * 1.15);

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.82, 0.76, 0.02),
      new THREE.Vector3(0.50, 0.45, 0.02),
      new THREE.Vector3(PAN_WORLD.x + 0.05, -0.36, 0.0)
    );
    const streamGeom = new THREE.TubeGeometry(curve, isMobile ? 22 : 36, 0.036, isMobile ? 12 : 18, false);
    const dropGeom = new THREE.SphereGeometry(1, 10, 10);

    return { pitcherGeom, pitcherHandle, streamGeom, dropGeom };
  }, [isMobile]);

  const materials = useMemo(() => {
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#e6e8eb',
      metalness: 0.88,
      roughness: 0.18,
    });
    const brassBandMat = new THREE.MeshStandardMaterial({
      color: '#cfa152',
      metalness: 0.86,
      roughness: 0.24,
    });
    const dropletMat = new THREE.MeshPhysicalMaterial({
      color: '#fffcf0',
      roughness: 0.12,
      metalness: 0,
      clearcoat: 0.7,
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

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const p = progress.current;

    const enterT = smoothstep(0.31, 0.36, p);
    const exitT = smoothstep(0.43, 0.48, p);
    const active = p > 0.3 && p < 0.49;

    groupRef.current.visible = active;
    if (!active) return;

    if (pitcherRef.current) {
      const px = THREE.MathUtils.lerp(2.1, 1.06, enterT) + exitT * 1.1;
      const py = THREE.MathUtils.lerp(0.95, 0.74, enterT) + exitT * 0.45;
      const tilt = THREE.MathUtils.lerp(0.1, 0.96, smoothstep(0.33, 0.38, p)) * (1 - exitT);

      pitcherRef.current.position.set(px, py, 0.02);
      pitcherRef.current.rotation.set(0, 0, tilt);
    }

    const pourStrength = smoothstep(0.34, 0.37, p) * (1 - smoothstep(0.42, 0.455, p));
    const extendDown = smoothstep(0.335, 0.365, p);

    if (streamMatRef.current) {
      streamMatRef.current.uniforms.uTime.value = clock.elapsedTime;
      streamMatRef.current.uniforms.uFlow.value = pourStrength;
      streamMatRef.current.uniforms.uProgressTrim.value = extendDown;
    }

    if (dropletsRef.current) {
      dropletsRef.current.visible = pourStrength > 0.08;
      if (dropletsRef.current.visible) {
        const impactY = THREE.MathUtils.lerp(-0.48, -0.34, smoothstep(0.34, 0.44, p));
        for (let i = 0; i < dropCount; i++) {
          const s = dropletSeeds[i];
          const life = (clock.elapsedTime * s.speed + s.phase) % 1;
          const arcY = Math.sin(life * Math.PI) * 0.24 * pourStrength;
          const rad = (0.06 + life * s.rad * 1.8) * pourStrength;
          const sx = PAN_WORLD.x + 0.04 + Math.cos(s.ang) * rad;
          const sz = Math.sin(s.ang) * rad;
          const scale = s.size * (1 - life * 0.45) * pourStrength;

          dummy.position.set(sx, impactY + arcY, sz);
          dummy.scale.set(scale, scale * 1.35, scale);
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

      <instancedMesh
        ref={dropletsRef}
        args={[geometries.dropGeom, materials.dropletMat, dropCount]}
        frustumCulled={false}
      />
    </group>
  );
};
