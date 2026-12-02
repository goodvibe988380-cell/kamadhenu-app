import * as THREE from 'three';

export interface PouchTextures {
  frontMap: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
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
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D canvas context for Three.js textures');
  }
  return [canvas, ctx];
}

function paintFoilSeams(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Subtle silver metallized foil gradient base
  const foil = ctx.createLinearGradient(0, 0, w, h);
  foil.addColorStop(0, '#cfd3d7');
  foil.addColorStop(0.25, '#eef1f4');
  foil.addColorStop(0.5, '#b8bec5');
  foil.addColorStop(0.75, '#e8ecf0');
  foil.addColorStop(1, '#c3c8ce');
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed-foil micro lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

/**
 * Generates realistic stand-up foil pouch textures.
 * Automatically crops whitespace around ./product-image.png and composites it
 * accurately onto the metallized front foil panel without invented packaging claims.
 */
export function createPouchTextures(onArtworkReady?: () => void): PouchTextures {
  const w = 1024;
  const h = 1240;

  // 1) Front Artwork Canvas (immediate placeholder + async crisp artwork composite)
  const [frontCanvas, frontCtx] = makeCanvas(w, h);
  paintFoilSeams(frontCtx, w, h);

  // Immediate pre-image artwork matching brand colors so first frame never renders blank
  const padX = Math.round(w * 0.085);
  const padY = Math.round(h * 0.055);
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  frontCtx.fillStyle = '#97cc21';
  frontCtx.fillRect(padX, padY, innerW, innerH);
  frontCtx.strokeStyle = '#234631';
  frontCtx.lineWidth = 10;
  frontCtx.strokeRect(padX + 14, padY + 14, innerW - 28, innerH - 28);

  frontCtx.fillStyle = '#FFFFFF';
  frontCtx.beginPath();
  frontCtx.arc(w / 2, h * 0.36, innerW * 0.23, 0, Math.PI * 2);
  frontCtx.fill();
  frontCtx.lineWidth = 10;
  frontCtx.strokeStyle = '#B82925';
  frontCtx.stroke();

  frontCtx.fillStyle = '#234631';
  frontCtx.font = 'bold 58px Georgia, serif';
  frontCtx.textAlign = 'center';
  frontCtx.fillText('KAMADHENU', w / 2, h * 0.56);

  frontCtx.fillStyle = '#B82925';
  frontCtx.font = 'bold 46px sans-serif';
  frontCtx.fillText('MILK JUNNU POWDER', w / 2, h * 0.67);

  const frontMap = new THREE.CanvasTexture(frontCanvas);
  frontMap.colorSpace = THREE.SRGBColorSpace;
  frontMap.anisotropy = 8;

  // 2) Back Silver Foil Canvas (clean metallized backing without invented claims)
  const [backCanvas, backCtx] = makeCanvas(w, h);
  paintFoilSeams(backCtx, w, h);
  backCtx.fillStyle = 'rgba(35, 70, 49, 0.9)';
  backCtx.fillRect(padX + 36, padY + 180, innerW - 72, innerH - 360);
  backCtx.strokeStyle = '#B88B43';
  backCtx.lineWidth = 6;
  backCtx.strokeRect(padX + 54, padY + 198, innerW - 108, innerH - 396);
  backCtx.fillStyle = '#F5EBD7';
  backCtx.font = 'bold 52px Georgia, serif';
  backCtx.textAlign = 'center';
  backCtx.fillText('KAMADHENU JUNNU', w / 2, h * 0.44);
  backCtx.fillStyle = '#D4A95A';
  backCtx.font = '600 30px sans-serif';
  backCtx.fillText('100g', w / 2, h * 0.50);
  backCtx.fillStyle = 'rgba(245, 235, 215, 0.78)';
  backCtx.font = '500 24px sans-serif';
  backCtx.fillText('Traditional Colostrum Milk Dessert Mix', w / 2, h * 0.57);

  const backMap = new THREE.CanvasTexture(backCanvas);
  backMap.colorSpace = THREE.SRGBColorSpace;
  backMap.anisotropy = 4;

  // 3) Bump Map for foil heat-seal crimps along perimeter + tear notch
  const [bumpCanvas, bumpCtx] = makeCanvas(512, 620);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 512, 620);

  // Subtle horizontal crimp ridges at top/bottom heat seals
  for (let y = 0; y < 38; y += 4) {
    bumpCtx.fillStyle = y % 8 === 0 ? '#b8b8b8' : '#585858';
    bumpCtx.fillRect(0, y, 512, 2);
  }
  for (let y = 582; y < 620; y += 4) {
    bumpCtx.fillStyle = y % 8 === 0 ? '#b8b8b8' : '#585858';
    bumpCtx.fillRect(0, y, 512, 2);
  }
  // Vertical crimp ridges along left & right seals
  for (let x = 0; x < 28; x += 4) {
    bumpCtx.fillStyle = x % 8 === 0 ? '#aeaeae' : '#606060';
    bumpCtx.fillRect(x, 0, 2, 620);
    bumpCtx.fillRect(512 - x - 2, 0, 2, 620);
  }
  // Subtle natural pouch crease shading
  const crease = bumpCtx.createLinearGradient(0, 0, 512, 620);
  crease.addColorStop(0, 'rgba(255,255,255,0.08)');
  crease.addColorStop(0.5, 'rgba(0,0,0,0.06)');
  crease.addColorStop(1, 'rgba(255,255,255,0.08)');
  bumpCtx.fillStyle = crease;
  bumpCtx.fillRect(30, 40, 452, 540);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  // 4) Roughness Map: glossy film center + semi-brushed metallized borders
  const [roughCanvas, roughCtx] = makeCanvas(512, 620);
  roughCtx.fillStyle = '#525252'; // Foil seals
  roughCtx.fillRect(0, 0, 512, 620);
  roughCtx.fillStyle = '#383838'; // Gloss laminated printed face
  roughCtx.fillRect(32, 34, 448, 552);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  // Async Load Real Product Artwork (/product-image.png) & Tight-Crop White Margin
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const iw = img.width;
      const ih = img.height;
      const [, probeCtx] = makeCanvas(iw, ih);
      probeCtx.drawImage(img, 0, 0);
      const imgData = probeCtx.getImageData(0, 0, iw, ih);
      const { data } = imgData;

      // Flood-fill outer neutral white/gray photo studio backdrop from edges so internal white circles stay untouched
      const visited = new Uint8Array(iw * ih);
      const queue = new Int32Array(iw * ih);
      let head = 0;
      let tail = 0;

      const isBackdropPixel = (idx4: number) => {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const a = data[idx4 + 3];
        if (a < 30) return true;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        return maxC > 195 && maxC - minC < 26;
      };

      const pushEdge = (x: number, y: number) => {
        const pIdx = y * iw + x;
        if (visited[pIdx]) return;
        if (isBackdropPixel(pIdx * 4)) {
          visited[pIdx] = 1;
          queue[tail++] = pIdx;
        }
      };

      for (let x = 0; x < iw; x++) {
        pushEdge(x, 0);
        pushEdge(x, ih - 1);
      }
      for (let y = 0; y < ih; y++) {
        pushEdge(0, y);
        pushEdge(iw - 1, y);
      }

      while (head < tail) {
        const pIdx = queue[head++];
        const px = pIdx % iw;
        const py = (pIdx - px) / iw;
        data[pIdx * 4 + 3] = 0; // Transparent outside pouch

        if (px > 0) pushEdge(px - 1, py);
        if (px < iw - 1) pushEdge(px + 1, py);
        if (py > 0) pushEdge(px, py - 1);
        if (py < ih - 1) pushEdge(px, py + 1);
      }

      let minX = iw;
      let minY = ih;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < ih; y++) {
        for (let x = 0; x < iw; x++) {
          const a = data[(y * iw + x) * 4 + 3];
          if (a > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      probeCtx.putImageData(imgData, 0, 0);

      const cropW = Math.max(10, maxX - minX);
      const cropH = Math.max(10, maxY - minY);

      paintFoilSeams(frontCtx, w, h);

      // Composite cutout authentic Kamadhenu pouch artwork cleanly to full bleed on foil base
      const [cropCanvas, cropCtx] = makeCanvas(w, h);
      cropCtx.drawImage(
        probeCtx.canvas,
        minX + 3,
        minY + 3,
        Math.max(10, cropW - 6),
        Math.max(10, cropH - 6),
        0,
        0,
        w,
        h
      );
      frontCtx.drawImage(cropCanvas, 0, 0);

      // Clean crisp brushed metallic foil trim framing pouch outer heat-seal borders
      const rimThick = 24;
      const topSeal = 44;
      const foilTrim = frontCtx.createLinearGradient(0, 0, w, 0);
      foilTrim.addColorStop(0, '#c6cbd0');
      foilTrim.addColorStop(0.5, '#e8ecf0');
      foilTrim.addColorStop(1, '#c6cbd0');
      frontCtx.fillStyle = foilTrim;
      frontCtx.fillRect(0, 0, w, topSeal);
      frontCtx.fillRect(0, h - 22, w, 22);
      frontCtx.fillRect(0, 0, rimThick, h);
      frontCtx.fillRect(w - rimThick, 0, rimThick, h);

      // Subtle glossy film highlight across pouch belly
      const spec = frontCtx.createLinearGradient(0, 0, w * 0.45, h);
      spec.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
      spec.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      spec.addColorStop(1, 'rgba(0, 0, 0, 0.04)');
      frontCtx.fillStyle = spec;
      frontCtx.fillRect(0, 0, w, h);

      frontMap.needsUpdate = true;
      onArtworkReady?.();
    } catch {
      onArtworkReady?.();
    }
  };
  img.onerror = () => {
    onArtworkReady?.();
  };
  img.src = './product-image.png';

  return {
    frontMap,
    backMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      frontMap.dispose();
      backMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates warm Indian teak / dark walnut wood textures for countertop & dining table.
 */
export function createWoodCounterMaps(): SurfaceTextureSet {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * size;
    const tone = i % 3 === 0 ? 'rgba(42, 24, 12, 0.28)' : 'rgba(130, 90, 56, 0.16)';
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin(x * 0.018 + i * 0.35) * 4.5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();

    bumpCtx.strokeStyle = i % 2 === 0 ? 'rgba(200,200,200,0.14)' : 'rgba(60,60,60,0.14)';
    bumpCtx.lineWidth = 1.5;
    bumpCtx.beginPath();
    bumpCtx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin(x * 0.018 + i * 0.35) * 4.5;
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
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#ddd0ba';
  ctx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#404040';
  bumpCtx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 4;
  const tileW = size / cols;
  const tileH = size / rows;
  const gap = 8;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offsetX = r % 2 === 1 ? tileW * 0.5 : 0;
      const x = ((c * tileW + offsetX) % size) - tileW * 0.5;
      for (const shift of [0, size]) {
        const tx = x + shift;
        if (tx + tileW < 0 || tx > size) continue;
        const warmth = (r * cols + c) % 3 === 0 ? '#f6efe0' : (r + c) % 2 === 0 ? '#efe3cb' : '#f3e9d6';
        ctx.fillStyle = warmth;
        ctx.fillRect(tx + gap / 2, r * tileH + gap / 2, tileW - gap, tileH - gap);

        // Subtle kiln glaze edge tint
        ctx.strokeStyle = 'rgba(184, 139, 67, 0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + gap / 2 + 2, r * tileH + gap / 2 + 2, tileW - gap - 4, tileH - gap - 4);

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
  grad.addColorStop(0, '#dfac58'); // Rich top caramelised custard tint
  grad.addColorStop(0.25, '#eed08a');
  grad.addColorStop(1, '#f5e4b4'); // Smooth creamy colostrum ivory body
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

  // Subtle weave lines
  for (let i = 0; i < size; i += 6) {
    ctx.fillStyle = i % 12 === 0 ? 'rgba(184, 139, 67, 0.14)' : 'rgba(35, 70, 49, 0.04)';
    ctx.fillRect(i, 0, 2, size);
    ctx.fillRect(0, i, size, 2);

    bumpCtx.fillStyle = i % 12 === 0 ? '#9e9e9e' : '#686868';
    bumpCtx.fillRect(i, 0, 3, size);
  }

  // Heritage forest-green & gold woven border stripes along left & right edges
  ctx.fillStyle = '#234631';
  ctx.fillRect(10, 0, 14, size);
  ctx.fillRect(size - 24, 0, 14, size);
  ctx.fillStyle = '#B88B43';
  ctx.fillRect(28, 0, 5, size);
  ctx.fillRect(size - 33, 0, 5, size);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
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
