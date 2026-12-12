import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PAN_WORLD, smoothstep } from './scenePose';
import type { QualityTier } from './types';

const STEAM_VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;

  void main() {
    vUv = uv;
    vSeed = aSeed;
    vec3 pos = position;
    float sway = sin(uTime * 1.45 + uv.y * 4.2 + aSeed) * 0.095 * uv.y;
    pos.x += sway;
    pos.z += cos(uTime * 1.15 + uv.y * 3.8 + aSeed) * 0.045 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
  }
`;

const STEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  varying float vSeed;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 3; i++) {
      v += amp * noise(p);
      p *= 2.04;
      amp *= 0.45;
    }
    return v;
  }

  void main() {
    // Gaussian-smooth radial mask so edges NEVER show hard vertical quad lines
    vec2 centered = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float xMask = pow(smoothstep(1.0, 0.0, abs(centered.x)), 1.6);
    float yMask = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.24, vUv.y);

    vec2 flowUv = vec2(vUv.x * 2.2 + vSeed, vUv.y * 2.5 - uTime * 0.62);
    float wisp = fbm(flowUv + vec2(sin(uTime * 0.65 + vUv.y * 3.2) * 0.34, 0.0));
    float alpha = smoothstep(0.24, 0.74, wisp) * xMask * yMask * uIntensity * 0.42;

    if (alpha <= 0.008) discard;
    vec3 warmSteam = mix(vec3(0.95, 0.92, 0.86), vec3(1.0, 0.98, 0.94), wisp);
    gl_FragColor = vec4(warmSteam, alpha);
  }
`;

interface CookingSteamEffectProps {
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
  demoTimeRef?: React.MutableRefObject<number>;
}

export const CookingSteamEffect: React.FC<CookingSteamEffectProps> = ({
  progress,
  quality,
  demoTimeRef,
}) => {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const isMobile = quality === 'mobile';
  const count = isMobile ? 5 : 8;

  const { geometry, transforms } = useMemo(() => {
    const geom = new THREE.PlaneGeometry(0.92, 1.35, 6, 10);
    const seeds = new Float32Array(count);
    const mats: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    // Keep all steam planes predominantly facing camera (+/- 22 deg) so none sit edge-on as sharp vertical lines
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const rad = 0.08 + (i % 3) * 0.14;
      seeds[i] = i * 1.91;

      dummy.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad * 0.55);
      dummy.rotation.set(0, ((i % 5) - 2) * 0.12, 0);
      dummy.scale.setScalar(0.86 + (i % 3) * 0.14);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }

    geom.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    return { geometry: geom, transforms: mats };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0 },
    }),
    []
  );

  useEffect(() => {
    const mesh = instRef.current;
    if (mesh) {
      transforms.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
    }
    return () => {
      geometry.dispose();
    };
  }, [geometry, transforms]);

  useFrame(({ clock }) => {
    if (!instRef.current || !matRef.current) return;
    const p = progress.current;
    const tSec = demoTimeRef ? demoTimeRef.current : clock.elapsedTime;
    const steamOn = smoothstep(0.495, 0.555, p) * (1 - smoothstep(0.625, 0.675, p));
    instRef.current.visible = steamOn > 0.01;
    if (!instRef.current.visible) return;

    matRef.current.uniforms.uTime.value = tSec;
    matRef.current.uniforms.uIntensity.value = steamOn;
  });

  return (
    <instancedMesh
      ref={instRef}
      args={[geometry, undefined, count]}
      position={[PAN_WORLD.x, PAN_WORLD.innerBottomY + 0.92, PAN_WORLD.z]}
      name="cooking-steam-plumes"
      frustumCulled={false}
      visible={false}
    >
      <shaderMaterial
        ref={matRef}
        vertexShader={STEAM_VERT}
        fragmentShader={STEAM_FRAG}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        uniforms={uniforms}
      />
    </instancedMesh>
  );
};
