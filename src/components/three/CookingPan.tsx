import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SurfaceTextureSet } from './textures';
import type { QualityTier } from './types';
import { PAN_WORLD, smoothstep } from './scenePose';

const LIQUID_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uRippleIntensity;
  uniform float uCookSimmer;
  uniform float uSetFactor;
  varying vec2 vUv;
  varying float vElev;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 centered = (uv - 0.5) * 2.0;
    float dist = length(centered);

    float rippleWave = sin(dist * 24.0 - uTime * 9.5) * exp(-dist * 1.9) * uRippleIntensity * 0.032;

    float boilAmp = uCookSimmer * (1.0 - uSetFactor * 0.82);
    float simmer = (sin(centered.x * 11.0 + uTime * 3.8) * cos(centered.y * 11.0 - uTime * 3.1)
                  + sin(dist * 15.0 - uTime * 4.5) * 0.5) * boilAmp * 0.016;

    float elev = rippleWave + simmer;
    pos.y += elev;
    vElev = elev;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normalize(normal + vec3(-elev * 2.2, 1.0, -elev * 2.2)));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LIQUID_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uMixSwirl;
  uniform float uSetFactor;
  uniform float uFillAlpha;
  varying vec2 vUv;
  varying float vElev;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0 || uFillAlpha <= 0.01) discard;

    float angle = atan(p.y, p.x);

    vec3 freshMilk = vec3(0.99, 0.97, 0.91);
    vec3 powderTint = vec3(0.95, 0.87, 0.65);
    vec3 cookedJunnu = vec3(0.92, 0.77, 0.45);
    vec3 outerCaramelRim = vec3(0.83, 0.63, 0.31);

    float swirlPattern = sin(angle * 4.0 + r * 8.0 - uTime * 2.6) * 0.5 + 0.5;
    vec3 blended = mix(freshMilk, powderTint, swirlPattern * uMixSwirl * 0.65);

    vec3 custard = mix(cookedJunnu, outerCaramelRim, smoothstep(0.45, 0.98, r) * 0.55);
    vec3 baseCol = mix(blended, custard, uSetFactor);

    vec3 V = normalize(vViewPos);
    vec3 N = normalize(vNormalView);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    vec3 L = normalize(vec3(0.45, 0.85, 0.5));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), mix(42.0, 76.0, uSetFactor)) * mix(0.45, 0.62, uSetFactor);

    float foam = smoothstep(0.84, 0.97, r) * (1.0 - uSetFactor * 0.7) * 0.14;
    vec3 col = baseCol + vec3(1.0, 0.97, 0.88) * (spec + fresnel * 0.16 + foam + vElev * 2.2);

    gl_FragColor = vec4(col, uFillAlpha);
  }
`;

interface CookingPanProps {
  progress: React.MutableRefObject<number>;
  copperTextures: SurfaceTextureSet;
  quality: QualityTier;
}

export const CookingPan: React.FC<CookingPanProps> = ({
  progress,
  copperTextures,
  quality,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const liquidMeshRef = useRef<THREE.Mesh>(null);
  const liquidMatRef = useRef<THREE.ShaderMaterial>(null);
  const emberMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const emberLightRef = useRef<THREE.PointLight>(null);

  const isMobile = quality === 'mobile';
  const radSegs = isMobile ? 36 : 64;

  const geometries = useMemo(() => {
    const outerPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.62, 0.0),
      new THREE.Vector2(0.76, 0.05),
      new THREE.Vector2(0.88, 0.22),
      new THREE.Vector2(0.93, 0.43),
      new THREE.Vector2(0.97, 0.47),
      new THREE.Vector2(0.92, 0.48),
      new THREE.Vector2(0.86, 0.42),
      new THREE.Vector2(0.80, 0.20),
      new THREE.Vector2(0.66, 0.055),
      new THREE.Vector2(0.0, 0.055),
    ];

    const vesselOuterGeom = new THREE.LatheGeometry(outerPoints, radSegs);
    const collarPoints = [
      new THREE.Vector2(0.89, 0.34),
      new THREE.Vector2(0.94, 0.44),
      new THREE.Vector2(0.985, 0.475),
      new THREE.Vector2(0.91, 0.485),
      new THREE.Vector2(0.85, 0.42),
      new THREE.Vector2(0.86, 0.34),
    ];
    const brassRimGeom = new THREE.LatheGeometry(collarPoints, radSegs);

    const liquidPlaneGeom = new THREE.PlaneGeometry(1.72, 1.72, isMobile ? 22 : 40, isMobile ? 22 : 40);
    liquidPlaneGeom.rotateX(-Math.PI / 2);

    const handleGeom = new THREE.TorusGeometry(0.16, 0.026, 12, 24, Math.PI * 1.15);
    const trivetRingGeom = new THREE.TorusGeometry(0.68, 0.032, 14, 48);
    const emberRingGeom = new THREE.RingGeometry(0.24, 0.56, 36);
    emberRingGeom.rotateX(-Math.PI / 2);

    return {
      vesselOuterGeom,
      brassRimGeom,
      liquidPlaneGeom,
      handleGeom,
      trivetRingGeom,
      emberRingGeom,
    };
  }, [isMobile, radSegs]);

  const materials = useMemo(() => {
    const copperMat = new THREE.MeshStandardMaterial({
      map: copperTextures.map,
      bumpMap: copperTextures.bumpMap,
      bumpScale: 0.018,
      metalness: 0.82,
      roughness: 0.32,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#cfa152',
      metalness: 0.88,
      roughness: 0.22,
    });

    const ironMat = new THREE.MeshStandardMaterial({
      color: '#2c2723',
      metalness: 0.65,
      roughness: 0.58,
    });

    return { copperMat, brassMat, ironMat };
  }, [copperTextures]);

  const liquidUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRippleIntensity: { value: 0 },
      uCookSimmer: { value: 0 },
      uMixSwirl: { value: 0 },
      uSetFactor: { value: 0 },
      uFillAlpha: { value: 0 },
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

    const visible = p > 0.13 && p < 0.66;
    groupRef.current.visible = visible;
    if (!visible) return;

    const enterT = smoothstep(0.14, 0.26, p);
    const exitT = smoothstep(0.59, 0.65, p);

    const posX = THREE.MathUtils.lerp(PAN_WORLD.x + 0.6, PAN_WORLD.x, enterT);
    const posZ = THREE.MathUtils.lerp(0, -1.65, exitT);
    const posY = THREE.MathUtils.lerp(PAN_WORLD.y - 0.65, PAN_WORLD.y, enterT) - exitT * 0.75;

    groupRef.current.position.set(posX, posY, posZ);
    groupRef.current.scale.setScalar(THREE.MathUtils.lerp(0.82, 1.0, enterT) * (1 - exitT * 0.2));

    const milkFill = smoothstep(0.32, 0.45, p);
    const powderBlend = smoothstep(0.30, 0.44, p);
    const ripple = smoothstep(0.32, 0.37, p) * (1 - smoothstep(0.45, 0.50, p));
    const cookWarmth = smoothstep(0.45, 0.53, p) * (1 - smoothstep(0.60, 0.67, p));
    const setFactor = smoothstep(0.49, 0.61, p);

    if (liquidMatRef.current) {
      liquidMatRef.current.uniforms.uTime.value = clock.elapsedTime;
      liquidMatRef.current.uniforms.uRippleIntensity.value = ripple;
      liquidMatRef.current.uniforms.uCookSimmer.value = cookWarmth;
      liquidMatRef.current.uniforms.uMixSwirl.value = powderBlend * (1 - setFactor * 0.6);
      liquidMatRef.current.uniforms.uSetFactor.value = setFactor;
      liquidMatRef.current.uniforms.uFillAlpha.value = smoothstep(0.31, 0.35, p);
    }

    if (liquidMeshRef.current) {
      liquidMeshRef.current.visible = milkFill > 0.02;
      const liquidY = THREE.MathUtils.lerp(0.08, 0.33, milkFill);
      const radiusScale = THREE.MathUtils.lerp(0.76, 0.99, milkFill);
      liquidMeshRef.current.position.y = liquidY;
      liquidMeshRef.current.scale.set(radiusScale, 1, radiusScale);
    }

    const heatIntensity = smoothstep(0.45, 0.52, p) * (1 - smoothstep(0.60, 0.65, p));
    if (emberMatRef.current) {
      emberMatRef.current.emissiveIntensity =
        0.25 + heatIntensity * 1.9 + Math.sin(clock.elapsedTime * 5) * 0.1 * heatIntensity;
    }
    if (emberLightRef.current) {
      emberLightRef.current.intensity = heatIntensity * 2.2;
    }
  });

  return (
    <group ref={groupRef} position={[PAN_WORLD.x, PAN_WORLD.y, PAN_WORLD.z]} name="cooking-pan-assembly">
      <mesh geometry={geometries.vesselOuterGeom} material={materials.copperMat} castShadow receiveShadow />
      <mesh geometry={geometries.brassRimGeom} material={materials.brassMat} castShadow receiveShadow />

      <mesh
        position={[-0.95, 0.34, 0]}
        rotation={[0, 0, Math.PI * 0.42]}
        geometry={geometries.handleGeom}
        material={materials.brassMat}
        castShadow
      />
      <mesh
        position={[0.95, 0.34, 0]}
        rotation={[0, Math.PI, Math.PI * 0.42]}
        geometry={geometries.handleGeom}
        material={materials.brassMat}
        castShadow
      />

      <mesh ref={liquidMeshRef} position={[0, 0.08, 0]} geometry={geometries.liquidPlaneGeom} receiveShadow visible={false}>
        <shaderMaterial
          ref={liquidMatRef}
          vertexShader={LIQUID_VERT}
          fragmentShader={LIQUID_FRAG}
          transparent
          uniforms={liquidUniforms}
        />
      </mesh>

      <mesh
        position={[0, -0.09, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={geometries.trivetRingGeom}
        material={materials.ironMat}
        receiveShadow
      />

      <mesh position={[0, -0.135, 0]} geometry={geometries.emberRingGeom}>
        <meshStandardMaterial
          ref={emberMatRef}
          color="#3a1c0c"
          emissive="#ff7828"
          emissiveIntensity={0.2}
          roughness={0.8}
        />
      </mesh>
      <pointLight ref={emberLightRef} position={[0, -0.1, 0]} color="#ff8c3a" intensity={0} distance={2.8} />
    </group>
  );
};
