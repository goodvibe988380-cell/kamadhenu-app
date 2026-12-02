import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PAN_WORLD, smoothstep } from './scenePose';
import type { QualityTier } from './types';

const STEAM_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(uTime * 1.4 + uv.y * 4.2 + uSeed) * 0.09 * uv.y;
    pos.x += sway;
    pos.z += cos(uTime * 1.15 + uv.y * 3.8 + uSeed) * 0.06 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const STEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uSeed;
  varying vec2 vUv;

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
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
      v += amp * noise(p);
      p *= 2.02;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float xMask = smoothstep(1.0, 0.15, abs(centered.x));
    float yMask = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.25, vUv.y);

    vec2 flowUv = vec2(vUv.x * 2.4 + uSeed, vUv.y * 2.8 - uTime * 0.55);
    float wisp = fbm(flowUv + vec2(sin(uTime * 0.6 + vUv.y * 3.0) * 0.35, 0.0));
    float alpha = smoothstep(0.28, 0.74, wisp) * xMask * yMask * uIntensity * 0.44;

    if (alpha <= 0.005) discard;
    vec3 warmSteam = mix(vec3(0.98, 0.96, 0.90), vec3(1.0, 1.0, 0.98), wisp);
    gl_FragColor = vec4(warmSteam, alpha);
  }
`;

interface SteamPlumeProps {
  geometry: THREE.PlaneGeometry;
  x: number;
  z: number;
  rotY: number;
  scale: number;
  seed: number;
  progress: React.MutableRefObject<number>;
}

const SteamPlume: React.FC<SteamPlumeProps> = ({
  geometry,
  x,
  z,
  rotY,
  scale,
  seed,
  progress,
}) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uSeed: { value: seed },
    }),
    [seed]
  );

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    const p = progress.current;
    const steamOn = smoothstep(0.45, 0.51, p) * (1 - smoothstep(0.60, 0.66, p));
    if (steamOn <= 0.01) return;
    matRef.current.uniforms.uTime.value = clock.elapsedTime;
    matRef.current.uniforms.uIntensity.value = steamOn;
  });

  return (
    <mesh position={[x, 0, z]} rotation={[0, rotY, 0]} scale={scale} geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        vertexShader={STEAM_VERT}
        fragmentShader={STEAM_FRAG}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        uniforms={uniforms}
      />
    </mesh>
  );
};

interface CookingSteamEffectProps {
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
}

export const CookingSteamEffect: React.FC<CookingSteamEffectProps> = ({
  progress,
  quality,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const isMobile = quality === 'mobile';
  const count = isMobile ? 6 : 11;

  const geometry = useMemo(() => new THREE.PlaneGeometry(0.85, 1.45, 6, 12), []);

  const plumes = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => {
        const ang = (i / count) * Math.PI * 2;
        const rad = 0.08 + (i % 3) * 0.16;
        return {
          x: Math.cos(ang) * rad,
          z: Math.sin(ang) * rad,
          rotY: ang * 0.7,
          scale: 0.82 + (i % 4) * 0.12,
          seed: i * 1.73,
        };
      }),
    [count]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(() => {
    if (!groupRef.current) return;
    const p = progress.current;
    const steamOn = smoothstep(0.45, 0.51, p) * (1 - smoothstep(0.60, 0.66, p));
    groupRef.current.visible = steamOn > 0.01;
  });

  return (
    <group
      ref={groupRef}
      position={[PAN_WORLD.x, PAN_WORLD.innerBottomY + 0.92, PAN_WORLD.z]}
      name="cooking-steam-plumes"
      visible={false}
    >
      {plumes.map((pl, idx) => (
        <SteamPlume
          key={idx}
          geometry={geometry}
          x={pl.x}
          z={pl.z}
          rotY={pl.rotY}
          scale={pl.scale}
          seed={pl.seed}
          progress={progress}
        />
      ))}
    </group>
  );
};
