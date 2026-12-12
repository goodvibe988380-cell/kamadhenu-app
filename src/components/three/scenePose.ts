import * as THREE from 'three';

export const PAN_WORLD = {
  x: 0.48,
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
 * so Packet Reveal -> Kitchen -> Upright Packet Open -> Uncropped Powder Pour -> Finale
 * all frame cleanly inside the 16:9 safe zone without navbar clipping.
 *
 * Timeline (26s total):
 *  0.000 - 0.115 : Beat 1 - Studio Reveal
 *  0.115 - 0.200 : Beat 2 - Into The Kitchen (grounded beside copper kadai)
 *  0.200 - 0.315 : Beat 3 - Packet Open (upright center-right hero tear-open)
 *  0.315 - 0.408 : Beat 4A - Powder Pour into kadai (uncropped!)
 *  0.408 - 0.500 : Beat 4B - Pure Milk Pour & Blend (pouch exits cleanly)
 *  0.500 - 0.662 : Beat 5 - Gentle Cooking, Stirring & Steam
 *  0.662 - 0.792 : Beat 6 - Slicing & Plating
 *  0.792 - 0.908 : Beat 7 - Family Dining Table
 *  0.908 - 1.000 : Beat 8 - Finale Paired Reveal
 */
export function getPacketWorldPose(p: number, elapsedTime: number, isMobile: boolean) {
  const heroX = isMobile ? 0.0 : 0.62;
  const heroY = isMobile ? -0.14 : -0.02;

  const tHeroRotate = smoothstep(0.0, 0.115, p);
  const tToKitchen = smoothstep(0.115, 0.195, p);
  const tToOpenPose = smoothstep(0.195, 0.235, p);
  const tPourLift = smoothstep(0.31, 0.345, p);
  const tPourTilt = smoothstep(0.328, 0.362, p);
  const tRetreat = smoothstep(0.382, 0.412, p);
  const tFinale = smoothstep(0.905, 0.96, p);

  const floatAmp = (1 - smoothstep(0.115, 0.19, p) + tFinale) * 0.018;
  const floatY = Math.sin(elapsedTime * 1.4) * floatAmp;

  let x = heroX;
  let y = heroY + floatY;
  let z = 0;
  let rotX = 0.04;
  let rotY = -0.36 + tHeroRotate * 0.56 + Math.sin(elapsedTime * 0.55) * 0.07;
  let rotZ = -0.02;
  let scale = isMobile ? 0.88 : 1.0;

  if (p < 0.52) {
    // Beat 2: Stand grounded on counter to the right of copper kadai (x=1.54, y=-0.04)
    x = THREE.MathUtils.lerp(heroX, 1.54, tToKitchen);
    // Beat 3: Bring upright pouch cleanly into foreground hero Packet Open framing (clear in front of copper pan!)
    x = THREE.MathUtils.lerp(x, 0.64, tToOpenPose);
    // Beat 4A: Glide left-above copper kadai (PAN_WORLD.x = 0.48) so powder pours cleanly into center
    x = THREE.MathUtils.lerp(x, -0.06, tPourLift);
    // Beat 4A -> 4B: Retreat smoothly and completely out of frame before milk pitcher arrives
    x = THREE.MathUtils.lerp(x, -2.65, tRetreat);

    y = THREE.MathUtils.lerp(heroY, -0.04, tToKitchen);
    y = THREE.MathUtils.lerp(y, 0.16, tToOpenPose);
    y = THREE.MathUtils.lerp(y, 0.72, tPourLift);
    y = THREE.MathUtils.lerp(y, 2.35, tRetreat) + floatY;

    z = THREE.MathUtils.lerp(0, -0.18, tToKitchen);
    z = THREE.MathUtils.lerp(z, 1.05, tToOpenPose);
    z = THREE.MathUtils.lerp(z, 0.06, tPourLift);

    rotX = THREE.MathUtils.lerp(0.04, 0.02, tToOpenPose);
    rotX = THREE.MathUtils.lerp(rotX, 0.14, tPourTilt);

    rotY = THREE.MathUtils.lerp(rotY, -0.26, tToKitchen);
    rotY = THREE.MathUtils.lerp(rotY, -0.14, tToOpenPose);
    rotY = THREE.MathUtils.lerp(rotY, -0.10, tPourLift);

    rotZ = THREE.MathUtils.lerp(-0.02, 0.0, tToOpenPose);
    // Tilt ~108 deg (-1.88 rad) so mouth faces cleanly downward toward pan center without leaving upper frame
    rotZ = THREE.MathUtils.lerp(rotZ, -1.86, tPourTilt);

    scale = THREE.MathUtils.lerp(isMobile ? 0.88 : 1.0, 0.82, tToKitchen);
    scale = THREE.MathUtils.lerp(scale, 0.88, tToOpenPose);
    scale = THREE.MathUtils.lerp(scale, 0.78, tPourLift);
    scale = THREE.MathUtils.lerp(scale, 0.70, tRetreat);
  } else {
    // Beat 8: Finale paired pouch & plated Junnu dessert cleanly right-of-center on marble pedestal
    const finalX = isMobile ? -0.34 : 0.20;
    const finalY = isMobile ? -0.04 : -0.02;
    x = THREE.MathUtils.lerp(finalX - 1.15, finalX, tFinale);
    y = THREE.MathUtils.lerp(finalY + 0.28, finalY, tFinale) + Math.sin(elapsedTime * 1.25) * 0.014;
    z = THREE.MathUtils.lerp(0.35, 0.06, tFinale);
    rotX = 0.03;
    rotY = THREE.MathUtils.lerp(-0.42, -0.16 + Math.sin(elapsedTime * 0.42) * 0.05, tFinale);
    rotZ = 0;
    scale = THREE.MathUtils.lerp(0.76, isMobile ? 0.76 : 0.90, tFinale);
  }

  // Packet Open tear animation starts unmistakably while upright in Beat 3 (0.215 -> 0.295)
  // and stays open through the powder pour (0.315 -> 0.43)
  const tearProgress = p < 0.50 ? smoothstep(0.215, 0.285, p) : 0;
  const tearOpen = p < 0.50 ? tearProgress * (1 - smoothstep(0.44, 0.49, p)) : 0;

  return {
    position: [x, y, z] as [number, number, number],
    rotation: [rotX, rotY, rotZ] as [number, number, number],
    scale,
    tearOpen,
    tearProgress,
    visible: p < 0.414 || p > 0.895,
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
  _mouthTmp.set(0, 0.68, 0.02).multiplyScalar(pose.scale);
  _eulerTmp.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);
  _mouthTmp.applyEuler(_eulerTmp);
  out.set(pose.position[0], pose.position[1], pose.position[2]).add(_mouthTmp);
  return out;
}
