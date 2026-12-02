import * as THREE from 'three';

export const PAN_WORLD = {
  x: 0.32,
  y: -0.66,
  z: 0.0,
  innerBottomY: -0.60,
  rimY: -0.20,
  innerRadiusBottom: 0.66,
  innerRadiusTop: 0.88,
} as const;

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic pose calculator shared between the 3D sculpted doypack pouch and powder emitter
 * so falling colostrum grains always stream directly from the open pouch spout.
 */
export function getPacketWorldPose(p: number, elapsedTime: number, isMobile: boolean) {
  const heroX = isMobile ? 0.0 : 0.44;
  const heroY = isMobile ? -0.14 : -0.02;

  const tHeroRotate = smoothstep(0.0, 0.14, p);
  const tToKitchen = smoothstep(0.13, 0.22, p);
  const tPourHover = smoothstep(0.28, 0.35, p);
  const tPourTilt = smoothstep(0.31, 0.37, p);
  const tRetreat = smoothstep(0.41, 0.48, p);
  const tFinale = smoothstep(0.87, 0.94, p);

  const floatAmp = (1 - smoothstep(0.14, 0.22, p) + tFinale) * 0.02;
  const floatY = Math.sin(elapsedTime * 1.4) * floatAmp;

  let x = heroX;
  let y = heroY + floatY;
  let z = 0;
  let rotX = 0.04;
  // Scroll rotates smoothly from -0.34 three-quarter showcase angle (revealing 3D depth/foil seam) to +0.20
  let rotY = -0.34 + tHeroRotate * 0.54 + Math.sin(elapsedTime * 0.5) * 0.08;
  let rotZ = -0.02;
  let scale = isMobile ? 0.88 : 1.0;

  if (p < 0.52) {
    // Scene 02 frames pouch cleanly in midground right-behind copper kadai (clear of pan rim & right chapter rail)
    x = THREE.MathUtils.lerp(heroX, isMobile ? 1.05 : 1.50, tToKitchen);
    x = THREE.MathUtils.lerp(x, isMobile ? -0.18 : -0.30, tPourHover);
    x = THREE.MathUtils.lerp(x, -1.75, tRetreat);

    y = THREE.MathUtils.lerp(heroY, 0.24, tToKitchen);
    y = THREE.MathUtils.lerp(y, isMobile ? 0.84 : 0.92, tPourHover);
    y = THREE.MathUtils.lerp(y, 1.95, tRetreat) + floatY;

    z = THREE.MathUtils.lerp(0, -0.34, tToKitchen);
    z = THREE.MathUtils.lerp(z, 0.06, tPourHover);

    rotX = THREE.MathUtils.lerp(0.04, 0.14, tPourTilt);
    rotY = THREE.MathUtils.lerp(rotY, -0.24, tToKitchen);
    rotY = THREE.MathUtils.lerp(rotY, -0.14, tPourHover);
    rotZ = THREE.MathUtils.lerp(-0.02, -0.02, tToKitchen);
    rotZ = THREE.MathUtils.lerp(rotZ, isMobile ? -1.42 : -1.56, tPourTilt);

    scale = THREE.MathUtils.lerp(isMobile ? 0.88 : 1.0, 0.78, tToKitchen);
    scale = THREE.MathUtils.lerp(scale, 0.74, tRetreat);
  } else {
    // Scene 07 Finale pairs pouch cleanly at left-center of plinth with wide breathing room before plated dessert
    const finalX = isMobile ? -0.34 : 0.02;
    const finalY = isMobile ? -0.04 : -0.02;
    x = THREE.MathUtils.lerp(finalX - 1.1, finalX, tFinale);
    y = THREE.MathUtils.lerp(finalY + 0.3, finalY, tFinale) + Math.sin(elapsedTime * 1.25) * 0.016;
    z = THREE.MathUtils.lerp(0.35, 0.04, tFinale);
    rotX = 0.03;
    rotY = THREE.MathUtils.lerp(-0.42, -0.18 + Math.sin(elapsedTime * 0.42) * 0.06, tFinale);
    rotZ = 0;
    scale = THREE.MathUtils.lerp(0.76, isMobile ? 0.76 : 0.90, tFinale);
  }

  const tearOpen = p < 0.55 ? smoothstep(0.27, 0.34, p) * (1 - smoothstep(0.45, 0.50, p)) : 0;

  return {
    position: [x, y, z] as [number, number, number],
    rotation: [rotX, rotY, rotZ] as [number, number, number],
    scale,
    tearOpen,
    visible: p < 0.49 || p > 0.86,
  };
}

const _mouthTmp = new THREE.Vector3();
const _eulerTmp = new THREE.Euler();

export function getPouchMouthWorldPosition(
  p: number,
  elapsedTime: number,
  isMobile: boolean,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const pose = getPacketWorldPose(p, elapsedTime, isMobile);
  _mouthTmp.set(0, 0.70, 0.02).multiplyScalar(pose.scale);
  _eulerTmp.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);
  _mouthTmp.applyEuler(_eulerTmp);
  out.set(pose.position[0], pose.position[1], pose.position[2]).add(_mouthTmp);
  return out;
}
