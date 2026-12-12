import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getPouchMouthWorldPosition, PAN_WORLD, smoothstep } from './scenePose';
import type { QualityTier } from './types';

const POWDER_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aScatter;
  uniform float uTime;
  uniform float uFlow;
  uniform vec3 uOrigin;
  uniform vec3 uTarget;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    float cycle = fract(aPhase + uTime * 1.35);
    float fall = pow(cycle, 1.48);

    vec3 arcPos = mix(uOrigin, uTarget, fall);
    float spread = smoothstep(0.04, 0.96, fall);
    arcPos.x += aScatter.x * spread * 0.14 + sin(uTime * 4.2 + aPhase * 18.0) * 0.015 * spread;
    arcPos.z += aScatter.z * spread * 0.14 + cos(uTime * 3.6 + aPhase * 15.0) * 0.015 * spread;
    arcPos.y += sin(fall * 3.14159) * 0.05;

    vAlpha = uFlow * smoothstep(0.0, 0.12, cycle) * (1.0 - smoothstep(0.84, 1.0, cycle));

    vec4 mvPos = modelViewMatrix * vec4(arcPos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp((aSize * uPixelRatio) / max(-mvPos.z, 0.5), 1.5, 11.0);
  }
`;

const POWDER_FRAG = /* glsl */ `
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 c = gl_PointCoord - vec2(0.5);
    float dist = length(c);
    if (dist > 0.5) discard;
    float soft = smoothstep(0.5, 0.10, dist);
    vec3 col = mix(vec3(0.95, 0.87, 0.67), vec3(1.0, 0.97, 0.89), soft);
    gl_FragColor = vec4(col, soft * vAlpha * 0.92);
  }
`;

interface PowderParticleSystemProps {
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
  demoTimeRef?: React.MutableRefObject<number>;
}

export const PowderParticleSystem: React.FC<PowderParticleSystemProps> = ({
  progress,
  quality,
  demoTimeRef,
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
  const isMobile = quality === 'mobile';
  const count = isMobile ? 120 : 280;
  const mouthTmp = useMemo(() => new THREE.Vector3(), []);

  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    const scatter = new Float32Array(count * 3);

    let seed = 77;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      phases[i] = rand();
      sizes[i] = isMobile ? 12 + rand() * 14 : 14 + rand() * 16;
      const angle = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand());
      scatter[i * 3] = Math.cos(angle) * rad;
      scatter[i * 3 + 1] = rand() * 0.16;
      scatter[i * 3 + 2] = Math.sin(angle) * rad;
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
    return geom;
  }, [count, isMobile]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFlow: { value: 0 },
      uOrigin: { value: new THREE.Vector3(PAN_WORLD.x - 0.1, 0.56, 0.04) },
      uTarget: { value: new THREE.Vector3(PAN_WORLD.x - 0.02, -0.52, 0.0) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const p = progress.current;
    const tSec = demoTimeRef ? demoTimeRef.current : clock.elapsedTime;
    const flow = smoothstep(0.325, 0.352, p) * (1 - smoothstep(0.39, 0.415, p));

    pointsRef.current.visible = flow > 0.01;
    if (!pointsRef.current.visible || !shaderMatRef.current) return;

    getPouchMouthWorldPosition(p, tSec, isMobile, mouthTmp);
    shaderMatRef.current.uniforms.uOrigin.value.copy(mouthTmp);
    shaderMatRef.current.uniforms.uTime.value = tSec;
    shaderMatRef.current.uniforms.uFlow.value = flow;
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false} visible={false}>
      <shaderMaterial
        ref={shaderMatRef}
        vertexShader={POWDER_VERT}
        fragmentShader={POWDER_FRAG}
        transparent
        depthWrite={false}
        uniforms={uniforms}
      />
    </points>
  );
};
