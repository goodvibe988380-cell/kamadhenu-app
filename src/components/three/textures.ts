import * as THREE from 'three';

export interface PouchTextures {
  frontLabelMap: THREE.CanvasTexture;
  backLabelMap: THREE.CanvasTexture;
  foilColorMap: THREE.CanvasTexture;
  foilBumpMap: THREE.CanvasTexture;
  foilRoughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface SurfaceTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not create 2D canvas context for Three.js textures');
  }
  return [canvas, ctx];
}

function paintBrushedFoil(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const foil = ctx.createLinearGradient(0, 0, w, h);
  foil.addColorStop(0, '#b3bac2');
  foil.addColorStop(0.28, '#cbd1d8');
  foil.addColorStop(0.54, '#a6aeb7');
  foil.addColorStop(0.8, '#c7cdd5');
  foil.addColorStop(1, '#aeb5be');
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, w, h);

  // Fine metallic brushed grain lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

/**
 * Generates sharp, unblurred 3D stand-up foil pouch textures:
 * - frontLabelMap: extracts ONLY the native lime-green printed front panel from
 *   ./product-image.webp using perspective-aware boundary detection, eliminating all
 *   photographed studio backgrounds, grey edge halos, and uneven borders.
 * - foilColorMap / foilBumpMap / foilRoughnessMap: true PBR brushed metallized foil
 *   with crisp perimeter heat-seal crimp grooves for the 3D doypack shell.
 */
export function createPouchTextures(
  maxAnisotropy = 6,
  onArtworkReady?: () => void
): PouchTextures {
  // Match natural native density of extracted label artwork (~404 x 683) without muddy upscaling
  const lw = 440;
  const lh = 688;

  // 1) Front Printed Label Canvas
  const [frontCanvas, frontCtx] = makeCanvas(lw, lh);
  frontCtx.fillStyle = '#97cc21';
  frontCtx.fillRect(0, 0, lw, lh);
  frontCtx.strokeStyle = '#234631';
  frontCtx.lineWidth = 8;
  frontCtx.strokeRect(10, 10, lw - 20, lh - 20);
  frontCtx.fillStyle = '#FFFFFF';
  frontCtx.beginPath();
  frontCtx.arc(lw / 2, lh * 0.34, lw * 0.25, 0, Math.PI * 2);
  frontCtx.fill();
  frontCtx.lineWidth = 7;
  frontCtx.strokeStyle = '#B82925';
  frontCtx.stroke();
  frontCtx.fillStyle = '#234631';
  frontCtx.font = 'bold 34px Georgia, serif';
  frontCtx.textAlign = 'center';
  frontCtx.fillText('KAMADHENU', lw / 2, lh * 0.56);
  frontCtx.fillStyle = '#B82925';
  frontCtx.font = 'bold 26px sans-serif';
  frontCtx.fillText('MILK JUNNU POWDER', lw / 2, lh * 0.67);

  const frontLabelMap = new THREE.CanvasTexture(frontCanvas);
  frontLabelMap.colorSpace = THREE.SRGBColorSpace;
  frontLabelMap.anisotropy = Math.min(8, maxAnisotropy);
  frontLabelMap.minFilter = THREE.LinearMipmapLinearFilter;
  frontLabelMap.magFilter = THREE.LinearFilter;

  // 2) Compact Back Printed Band Canvas (harmonizes with brand without invented claims)
  const [backCanvas, backCtx] = makeCanvas(220, 344);
  backCtx.scale(0.5, 0.5);
  backCtx.fillStyle = '#97cc21';
  backCtx.fillRect(0, 0, 440, 688);
  backCtx.fillStyle = '#234631';
  backCtx.fillRect(28, 36, 384, 616);
  backCtx.strokeStyle = '#B88B43';
  backCtx.lineWidth = 4;
  backCtx.strokeRect(42, 50, 356, 588);
  backCtx.fillStyle = '#F5EBD7';
  backCtx.font = 'bold 34px Georgia, serif';
  backCtx.textAlign = 'center';
  backCtx.fillText('KAMADHENU', 220, 260);
  backCtx.fillStyle = '#D4A95A';
  backCtx.font = 'bold 20px Georgia, serif';
  backCtx.fillText('MILK JUNNU POWDER', 220, 304);
  backCtx.fillStyle = 'rgba(245, 235, 215, 0.85)';
  backCtx.font = '500 15px sans-serif';
  backCtx.fillText('Traditional Colostrum Milk Dessert Mix', 220, 355);
  backCtx.fillText('Net Qty: 100g', 220, 392);

  const backLabelMap = new THREE.CanvasTexture(backCanvas);
  backLabelMap.colorSpace = THREE.SRGBColorSpace;
  backLabelMap.anisotropy = Math.min(4, maxAnisotropy);

  // 3) Compact Brushed Metallized Silver Foil Base + Heat-Seal Crimp Maps (256x320)
  const [foilColorCanvas, foilColorCtx] = makeCanvas(256, 320);
  paintBrushedFoil(foilColorCtx, 256, 320);
  const foilColorMap = new THREE.CanvasTexture(foilColorCanvas);
  foilColorMap.colorSpace = THREE.SRGBColorSpace;
  foilColorMap.anisotropy = Math.min(6, maxAnisotropy);

  const [foilBumpCanvas, foilBumpCtx] = makeCanvas(256, 320);
  foilBumpCtx.fillStyle = '#808080';
  foilBumpCtx.fillRect(0, 0, 256, 320);

  for (let y = 0; y < 22; y += 3) {
    foilBumpCtx.fillStyle = y % 6 === 0 ? '#b8b8b8' : '#585858';
    foilBumpCtx.fillRect(0, y, 256, 1.5);
  }
  for (let y = 300; y < 320; y += 3) {
    foilBumpCtx.fillStyle = y % 6 === 0 ? '#b8b8b8' : '#585858';
    foilBumpCtx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 18; x += 3) {
    foilBumpCtx.fillStyle = x % 6 === 0 ? '#b0b0b0' : '#5e5e5e';
    foilBumpCtx.fillRect(x, 0, 1.5, 320);
    foilBumpCtx.fillRect(256 - x - 1.5, 0, 1.5, 320);
  }
  const foilBumpMap = new THREE.CanvasTexture(foilBumpCanvas);
  foilBumpMap.anisotropy = Math.min(4, maxAnisotropy);

  const [foilRoughCanvas, foilRoughCtx] = makeCanvas(256, 320);
  foilRoughCtx.fillStyle = '#565656';
  foilRoughCtx.fillRect(0, 0, 256, 320);
  foilRoughCtx.fillStyle = '#686868';
  foilRoughCtx.fillRect(0, 0, 256, 22);
  foilRoughCtx.fillRect(0, 300, 256, 20);
  foilRoughCtx.fillRect(0, 0, 16, 320);
  foilRoughCtx.fillRect(240, 0, 16, 320);
  const foilRoughnessMap = new THREE.CanvasTexture(foilRoughCanvas);

  // 4) Load Optimized WebP Packaging Image (./product-image.webp, PNG fallback) & Extract Label
  let triedPngFallback = false;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const iw = img.width;
      const ih = img.height;
      const [, srcCtx] = makeCanvas(iw, ih);
      srcCtx.drawImage(img, 0, 0);
      const srcImg = srcCtx.getImageData(0, 0, iw, ih);
      const sData = srcImg.data;

      // Detect exact left/right bounds of the lime-green printed front panel per scanline
      const isGreenLabelPixel = (x: number, y: number) => {
        const idx = (y * iw + x) * 4;
        const r = sData[idx];
        const g = sData[idx + 1];
        const b = sData[idx + 2];
        return g - b > 42 && g > 105 && r < 220;
      };

      // Find vertical span of green panel around horizontal center
      let yStart = 66;
      let yEnd = ih - 76;
      for (let y = 30; y < Math.floor(ih * 0.25); y++) {
        let count = 0;
        for (let x = Math.floor(iw * 0.25); x < Math.floor(iw * 0.75); x++) {
          if (isGreenLabelPixel(x, y)) count++;
        }
        if (count > iw * 0.32) {
          yStart = y + 3; // Step cleanly inside curved upper foil rim
          break;
        }
      }
      for (let y = ih - 30; y > Math.floor(ih * 0.75); y--) {
        let count = 0;
        for (let x = Math.floor(iw * 0.28); x < Math.floor(iw * 0.72); x++) {
          if (isGreenLabelPixel(x, y)) count++;
        }
        if (count > iw * 0.30) {
          yEnd = y - 4; // Step cleanly inside bottom curved seam
          break;
        }
      }

      // Compute smoothed left(y) and right(y) edge lines across the printed panel
      const rowLeft = new Float32Array(lh);
      const rowRight = new Float32Array(lh);
      for (let dy = 0; dy < lh; dy++) {
        const sy = Math.round(THREE.MathUtils.lerp(yStart, yEnd, dy / (lh - 1)));
        let lEdge = iw * 0.22;
        let rEdge = iw * 0.78;
        for (let x = Math.floor(iw * 0.14); x < Math.floor(iw * 0.45); x++) {
          if (isGreenLabelPixel(x, sy)) {
            lEdge = x + 3; // Inset slightly past any silver edge fringe
            break;
          }
        }
        for (let x = Math.floor(iw * 0.86); x > Math.floor(iw * 0.55); x--) {
          if (isGreenLabelPixel(x, sy)) {
            rEdge = x - 3;
            break;
          }
        }
        // Clamp against curved corner notches at very top & bottom so label stays full-bleed green
        const vNorm = dy / (lh - 1);
        if (vNorm < 0.05 || vNorm > 0.94) {
          lEdge = Math.min(lEdge, 140);
          rEdge = Math.max(rEdge, 540);
        }
        rowLeft[dy] = lEdge;
        rowRight[dy] = rEdge;
      }

      // Resample using bilinear interpolation directly into frontCanvas (sharp, unblurred, zero grey border)
      const outImg = frontCtx.createImageData(lw, lh);
      const oData = outImg.data;

      const sampleBilinear = (sx: number, sy: number, ch: number) => {
        const x0 = Math.max(0, Math.min(iw - 2, Math.floor(sx)));
        const y0 = Math.max(0, Math.min(ih - 2, Math.floor(sy)));
        const fx = sx - x0;
        const fy = sy - y0;
        const i00 = (y0 * iw + x0) * 4 + ch;
        const i10 = (y0 * iw + x0 + 1) * 4 + ch;
        const i01 = ((y0 + 1) * iw + x0) * 4 + ch;
        const i11 = ((y0 + 1) * iw + x0 + 1) * 4 + ch;
        const top = sData[i00] * (1 - fx) + sData[i10] * fx;
        const bot = sData[i01] * (1 - fx) + sData[i11] * fx;
        return top * (1 - fy) + bot * fy;
      };

      for (let dy = 0; dy < lh; dy++) {
        const sy = THREE.MathUtils.lerp(yStart, yEnd, dy / (lh - 1));
        const xL = rowLeft[dy];
        const xR = rowRight[dy];
        for (let dx = 0; dx < lw; dx++) {
          const sx = THREE.MathUtils.lerp(xL, xR, dx / (lw - 1));
          const oIdx = (dy * lw + dx) * 4;
          oData[oIdx] = Math.round(sampleBilinear(sx, sy, 0));
          oData[oIdx + 1] = Math.round(sampleBilinear(sx, sy, 1));
          oData[oIdx + 2] = Math.round(sampleBilinear(sx, sy, 2));
          oData[oIdx + 3] = 255;
        }
      }

      frontCtx.putImageData(outImg, 0, 0);
      frontLabelMap.needsUpdate = true;
      onArtworkReady?.();
    } catch {
      onArtworkReady?.();
    }
  };
  img.onerror = () => {
    if (!triedPngFallback) {
      triedPngFallback = true;
      img.src = './product-image.png';
      return;
    }
    onArtworkReady?.();
  };
  img.src = './product-image.webp';

  return {
    frontLabelMap,
    backLabelMap,
    foilColorMap,
    foilBumpMap,
    foilRoughnessMap,
    dispose: () => {
      frontLabelMap.dispose();
      backLabelMap.dispose();
      foilColorMap.dispose();
      foilBumpMap.dispose();
      foilRoughnessMap.dispose();
    },
  };
}

/**
 * Generates warm Indian teak / dark walnut wood textures for countertop & dining table.
 */
export function createWoodCounterMaps(): SurfaceTextureSet {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#4c301c';
  ctx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 96; i++) {
    const y = (i / 96) * size;
    const tone = i % 3 === 0 ? 'rgba(34, 18, 9, 0.3)' : 'rgba(116, 78, 46, 0.16)';
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1.2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin(x * 0.036 + i * 0.35) * 2.5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();

    bumpCtx.strokeStyle = i % 2 === 0 ? 'rgba(195,195,195,0.14)' : 'rgba(65,65,65,0.14)';
    bumpCtx.lineWidth = 1.2;
    bumpCtx.beginPath();
    bumpCtx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin(x * 0.036 + i * 0.35) * 2.5;
      bumpCtx.lineTo(x, y + wave);
    }
    bumpCtx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1.5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1.5);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Artisanal ceramic kitchen wall tiles in warm cream ivory & gold grout accent.
 */
export function createKitchenTileMaps(): SurfaceTextureSet {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#cfc2ac';
  ctx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#404040';
  bumpCtx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 4;
  const tileW = size / cols;
  const tileH = size / rows;
  const gap = 4;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offsetX = r % 2 === 1 ? tileW * 0.5 : 0;
      const x = ((c * tileW + offsetX) % size) - tileW * 0.5;
      for (const shift of [0, size]) {
        const tx = x + shift;
        if (tx + tileW < 0 || tx > size) continue;
        const warmth = (r * cols + c) % 3 === 0 ? '#ebe2d0' : (r + c) % 2 === 0 ? '#e3d5bd' : '#e8dec9';
        ctx.fillStyle = warmth;
        ctx.fillRect(tx + gap / 2, r * tileH + gap / 2, tileW - gap, tileH - gap);

        ctx.strokeStyle = 'rgba(184, 139, 67, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx + gap / 2 + 1, r * tileH + gap / 2 + 1, tileW - gap - 2, tileH - gap - 2);

        bumpCtx.fillStyle = '#d4d4d4';
        bumpCtx.fillRect(tx + gap / 2, r * tileH + gap / 2, tileW - gap, tileH - gap);
      }
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1.5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1.5);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Handcrafted hammered copper texture for traditional cooking vessel exterior.
 */
export function createHammeredCopperMaps(): SurfaceTextureSet {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#b9693d';
  ctx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  let seed = 42;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 240; i++) {
    const cx = nextRand() * size;
    const cy = nextRand() * size;
    const rad = 7 + nextRand() * 10;

    const colGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    colGrad.addColorStop(0, 'rgba(220, 145, 92, 0.35)');
    colGrad.addColorStop(1, 'rgba(130, 62, 30, 0.15)');
    ctx.fillStyle = colGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    const bumpGrad = bumpCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    bumpGrad.addColorStop(0, '#505050');
    bumpGrad.addColorStop(0.75, '#a8a8a8');
    bumpGrad.addColorStop(1, '#808080');
    bumpCtx.fillStyle = bumpGrad;
    bumpCtx.beginPath();
    bumpCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bumpCtx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates appetizing natural Junnu custard micro-pore & caramel sheen texture.
 */
export function createJunnuDessertMaps(): SurfaceTextureSet {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#dfac58');
  grad.addColorStop(0.25, '#eed08a');
  grad.addColorStop(1, '#f5e4b4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  let seed = 108;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 320; i++) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    const r = 1.2 + nextRand() * 2.8;
    ctx.fillStyle = nextRand() > 0.5 ? 'rgba(184, 139, 67, 0.14)' : 'rgba(255, 250, 232, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bumpCtx.fillStyle = nextRand() > 0.4 ? 'rgba(65, 65, 65, 0.35)' : 'rgba(195, 195, 195, 0.25)';
    bumpCtx.beginPath();
    bumpCtx.arc(x, y, r, 0, Math.PI * 2);
    bumpCtx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Handwoven natural cotton & gold-thread table runner texture.
 */
export function createWovenRunnerMaps(): SurfaceTextureSet {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#efe2c8';
  ctx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < size; i += 6) {
    ctx.fillStyle = i % 12 === 0 ? 'rgba(184, 139, 67, 0.14)' : 'rgba(35, 70, 49, 0.04)';
    ctx.fillRect(i, 0, 2, size);
    ctx.fillRect(0, i, size, 2);

    bumpCtx.fillStyle = i % 12 === 0 ? '#9e9e9e' : '#686868';
    bumpCtx.fillRect(i, 0, 3, size);
  }

  ctx.fillStyle = '#234631';
  ctx.fillRect(10, 0, 14, size);
  ctx.fillRect(size - 24, 0, 14, size);
  ctx.fillStyle = '#B88B43';
  ctx.fillRect(28, 0, 5, size);
  ctx.fillRect(size - 33, 0, 5, size);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 2);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Pure Three.js PMREM studio reflection environment calibrated so brushed metallized
 * foil gleams naturally without blinding highlights or dependency overhead.
 */
export function createBalancedStudioEnv(gl: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(gl);
  pmrem.compileEquirectangularShader();

  const virtScene = new THREE.Scene();
  virtScene.background = new THREE.Color('#6f757d');

  const disposables: Array<{ dispose: () => void }> = [];
  const addPanel = (
    color: string,
    intensity: number,
    scale: [number, number],
    pos: [number, number, number],
    lookAt: [number, number, number]
  ) => {
    const geom = new THREE.PlaneGeometry(scale[0], scale[1]);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    virtScene.add(mesh);
    disposables.push(geom, mat);
  };

  try {
    addPanel('#fff8ea', 1.45, [7, 4.5], [4.2, 4.2, 4.6], [0, 0, 0]);
    addPanel('#f0ebe2', 0.95, [5, 4.5], [-4.5, 2.2, 4.0], [0, 0, 0]);
    addPanel('#dfc086', 1.1, [3.5, 5.5], [-4.8, 2.5, -2.5], [0, 0, 0]);
    addPanel('#ede4d4', 0.85, [6, 6], [0, 5.5, 0.5], [0, 0, 0]);
    addPanel('#c8b698', 0.45, [9, 6], [0, -3.5, 1.5], [0, 0, 0]);

    const rt = pmrem.fromScene(virtScene, 0.04);
    return rt.texture;
  } finally {
    disposables.forEach((d) => d.dispose());
    pmrem.dispose();
  }
}
