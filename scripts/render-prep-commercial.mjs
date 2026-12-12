import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const artifactDir = 'C:\\Users\\NITRO\\.gemini\\antigravity\\brain\\440f3589-70b1-4256-8fc2-58f9edd6b80d';
const outVideoDir = path.join(projectRoot, 'public', 'videos');
const outMp4Path = path.join(outVideoDir, 'kamadhenu-junnu-demo.mp4');
const outPosterPath = path.join(outVideoDir, 'kamadhenu-junnu-poster.jpg');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const muxerPath = path.join(projectRoot, 'node_modules', 'mp4-muxer', 'build', 'mp4-muxer.mjs');

fs.mkdirSync(outVideoDir, { recursive: true });
const muxerJs = fs.readFileSync(muxerPath, 'utf8');

const SHOTS = [
  {
    file: path.join(artifactDir, 'prep_step_01_1797067749270.jpg'),
    step: 'STEP 01 / 13',
    title: 'Gather Pure Ingredients',
    sub: 'Kamadhenu Milk Junnu Powder, fresh milk, natural jaggery & fresh cardamom',
    start: 0.0,
    end: 4.2,
    z0: 1.0,
    z1: 1.07,
    x0: 0,
    x1: -14,
    y0: 0,
    y1: -6,
    fx: 'sun',
  },
  {
    file: path.join(artifactDir, 'prep_step_02_1797068166630.jpg'),
    step: 'STEP 02 / 13',
    title: 'Break Natural Jaggery',
    sub: 'Break natural jaggery block into small pieces',
    start: 4.2,
    end: 7.8,
    z0: 1.01,
    z1: 1.09,
    x0: -12,
    x1: 14,
    y0: 4,
    y1: -6,
    fx: 'dust',
  },
  {
    file: path.join(artifactDir, 'prep_step_03a_jaggery_syrup_1797068166044.jpg'),
    step: 'STEP 03 / 13',
    title: 'Dissolve Jaggery in Warm Water',
    sub: 'Stir jaggery in warm water until dissolved into rich syrup',
    start: 7.8,
    end: 11.4,
    z0: 1.0,
    z1: 1.07,
    x0: 10,
    x1: -8,
    y0: 6,
    y1: -6,
    fx: 'steam',
  },
  {
    file: path.join(artifactDir, 'prep_step_03b_straining_jaggery_1797068170963.jpg'),
    step: 'STEP 03 / 13',
    title: 'Filter Impurities & Cool',
    sub: 'Strain warm jaggery syrup cleanly and allow it to cool',
    start: 11.4,
    end: 15.0,
    z0: 1.02,
    z1: 1.09,
    x0: 0,
    x1: 0,
    y0: -10,
    y1: 10,
    fx: 'steam',
  },
  {
    file: path.join(artifactDir, 'prep_step_04_1797068179829.jpg'),
    step: 'STEP 04 / 13',
    title: 'Pour Fresh Milk',
    sub: 'Pour fresh milk into a clean cooking vessel',
    start: 15.0,
    end: 18.8,
    z0: 1.0,
    z1: 1.08,
    x0: 14,
    x1: -12,
    y0: -6,
    y1: 8,
    fx: 'sun',
  },
  {
    file: path.join(artifactDir, 'prep_step_05_pouring_whisking_1797068183346.jpg'),
    step: 'STEP 05 / 13',
    title: 'Add Kamadhenu Junnu Powder',
    sub: 'Gradually add powder per product instructions and mix without lumps',
    start: 18.8,
    end: 23.0,
    z0: 1.01,
    z1: 1.08,
    x0: -14,
    x1: 12,
    y0: -4,
    y1: 6,
    fx: 'dust',
  },
  {
    file: path.join(artifactDir, 'prep_step_06_1797068169164.jpg'),
    step: 'STEP 06 / 13',
    title: 'Add Filtered Jaggery Syrup',
    sub: 'Pour cooled jaggery syrup and blend evenly into the milk mixture',
    start: 23.0,
    end: 26.8,
    z0: 1.02,
    z1: 1.09,
    x0: -10,
    x1: 10,
    y0: -6,
    y1: 8,
    fx: 'sun',
  },
  {
    file: path.join(artifactDir, 'prep_step_07_1797068189966.jpg'),
    step: 'STEP 07 / 13',
    title: 'Crush & Add Fresh Cardamom',
    sub: 'Crush fresh cardamom pods and sprinkle aromatic cardamom powder',
    start: 26.8,
    end: 30.6,
    z0: 1.01,
    z1: 1.08,
    x0: -16,
    x1: 16,
    y0: 4,
    y1: -4,
    fx: 'dust',
  },
  {
    file: path.join(artifactDir, 'prep_step_08_whisking_mixture_1797068191103.jpg'),
    step: 'STEP 08 / 13',
    title: 'Mix Smooth & Uniform',
    sub: 'Whisk thoroughly until the preparation is smooth and uniform',
    start: 30.6,
    end: 34.4,
    z0: 1.0,
    z1: 1.09,
    x0: 8,
    x1: -10,
    y0: 4,
    y1: -4,
    fx: 'sun',
  },
  {
    file: path.join(artifactDir, 'prep_step_09_pouring_junnu_1797068258988.jpg'),
    step: 'STEP 09 / 13',
    title: 'Pour Into Heat-Safe Bowls',
    sub: 'Pour the prepared mixture evenly into clean heat-safe bowls',
    start: 34.4,
    end: 38.2,
    z0: 1.01,
    z1: 1.08,
    x0: 14,
    x1: -14,
    y0: -4,
    y1: 6,
    fx: 'sun',
  },
  {
    file: path.join(artifactDir, 'prep_step_10_1797068198955.jpg'),
    step: 'STEP 10 / 13',
    title: 'Steam Until Properly Set',
    sub: 'Place bowls inside a steamer and steam as instructed until set',
    start: 38.2,
    end: 42.4,
    z0: 1.0,
    z1: 1.08,
    x0: 0,
    x1: 0,
    y0: 8,
    y1: -8,
    fx: 'steam',
  },
  {
    file: path.join(projectRoot, 'public', 'landing', 'food', 'traditional-junnu.jpg'),
    step: 'STEP 11 / 13',
    title: 'Remove, Cool & Reveal Junnu',
    sub: 'Remove carefully, allow to cool, and reveal the set traditional Junnu',
    start: 42.4,
    end: 46.2,
    z0: 1.01,
    z1: 1.08,
    x0: -10,
    x1: 10,
    y0: 6,
    y1: -6,
    fx: 'steam',
  },
  {
    file: path.join(artifactDir, 'prep_step_12_1797068197741.jpg'),
    step: 'STEP 12 / 13',
    title: 'Soft, Delicate Texture',
    sub: 'Velvety, tender traditional colostrum custard texture ready to enjoy',
    start: 46.2,
    end: 50.2,
    z0: 1.0,
    z1: 1.1,
    x0: -6,
    x1: 8,
    y0: 6,
    y1: -6,
    fx: 'sun',
  },
  {
    file: path.join(artifactDir, 'junnu_prep_step_13_finale_1797068192773.jpg'),
    step: 'STEP 13 / 13',
    title: 'Kamadhenu Milk Junnu Powder',
    sub: 'A Taste of Tradition — Prepared Fresh at Home',
    start: 50.2,
    end: 55.0,
    z0: 1.06,
    z1: 1.0,
    x0: 8,
    x1: 0,
    y0: 0,
    y1: 0,
    fx: 'sun',
  },
];

for (const s of SHOTS) {
  if (!fs.existsSync(s.file)) {
    throw new Error(`Missing shot file: ${s.file}`);
  }
}

const serverPort = 9881;
const cdpPort = 9235;
const profDir = path.join(os.tmpdir(), `kamadhenu-prep-render-${Date.now()}`);

const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Prep Video Compositor</title></head>
<body style="margin:0;background:#1b1510;">
<canvas id="c" width="1280" height="720"></canvas>
<script type="module">
import { Muxer, ArrayBufferTarget } from '/mp4-muxer.mjs';

const SHOTS = ${JSON.stringify(
  SHOTS.map((s, idx) => ({ ...s, url: `/shot/${idx}` }))
)};

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function easeInOutSine(t) {
  return -(Math.cos(Math.PI * Math.max(0, Math.min(1, t))) - 1) / 2;
}

function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function drawCoverImage(ctx, img, w, h, zoom, offX, offY, alpha) {
  if (alpha <= 0.002) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = w / h;
  let drawW, drawH;
  if (imgRatio > canvasRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = (w - drawW) * 0.5 + offX;
  const dy = (h - drawH) * 0.5 + offY;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function drawSteamWisps(ctx, w, h, tSec, intensity) {
  if (intensity <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const cycle = ((tSec * 0.24 + i * 0.13) % 1);
    const fade = Math.sin(cycle * Math.PI) * intensity;
    const baseX = w * (0.36 + (i % 5) * 0.075) + Math.sin(tSec * 1.1 + i * 1.9) * 24 * cycle;
    const baseY = h * 0.58 - cycle * (h * 0.42);
    const rad = 52 + cycle * 72;
    const grad = ctx.createRadialGradient(baseX, baseY, 4, baseX, baseY, rad);
    grad.addColorStop(0, 'rgba(255, 250, 240, ' + (0.17 * fade).toFixed(3) + ')');
    grad.addColorStop(0.55, 'rgba(255, 248, 232, ' + (0.07 * fade).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(255, 248, 232, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(baseX, baseY, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDustMotes(ctx, w, h, tSec, intensity, warmColor) {
  if (intensity <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const seed = i * 1.618;
    const x = ((Math.sin(seed * 7.3) * 0.5 + 0.5) * 0.8 + 0.1) * w + Math.sin(tSec * 0.7 + seed) * 22;
    const y = ((Math.cos(seed * 5.1) * 0.5 + 0.5) * 0.7 + 0.12) * h - ((tSec * 18 + i * 29) % 120);
    const twinkle = (Math.sin(tSec * 2.4 + seed * 4.0) * 0.5 + 0.5) * intensity;
    const r = 1.6 + (i % 3) * 1.1;
    ctx.fillStyle = warmColor + (0.36 * twinkle).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSunGlow(ctx, w, h, tSec) {
  ctx.save();
  const gx = w * 0.18 + Math.sin(tSec * 0.35) * 24;
  const gy = h * 0.12;
  const grad = ctx.createRadialGradient(gx, gy, 20, gx, gy, w * 0.72);
  grad.addColorStop(0, 'rgba(255, 234, 188, 0.14)');
  grad.addColorStop(0.45, 'rgba(255, 224, 165, 0.05)');
  grad.addColorStop(1, 'rgba(255, 224, 165, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle filmic vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.34, w * 0.5, h * 0.5, w * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(20, 12, 6, 0.26)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawLowerThird(ctx, w, h, shot, localT, shotDur) {
  const enter = smoothstep(0.15, 0.55, localT);
  const exit = 1 - smoothstep(shotDur - 0.5, shotDur - 0.05, localT);
  const alpha = enter * exit;
  if (alpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  const slideY = (1 - enter) * 10;
  const boxX = 28;
  const boxY = h - 98 + slideY;
  const padX = 18;

  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  const stepText = shot.step;
  ctx.font = '700 20px Georgia, serif';
  const titleW = ctx.measureText(shot.title).width;
  ctx.font = '500 14px "Segoe UI", system-ui, sans-serif';
  const subW = ctx.measureText(shot.sub).width;
  const boxW = Math.min(w - 56, Math.max(titleW, subW, 240) + padX * 2 + 12);
  const boxH = 74;

  // Rounded dark heritage-green card with subtle gold trim
  ctx.fillStyle = 'rgba(22, 44, 31, 0.84)';
  ctx.strokeStyle = 'rgba(212, 169, 90, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  // Step tag
  ctx.fillStyle = '#e6c278';
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(stepText, boxX + padX, boxY + 20);

  // Title
  ctx.fillStyle = '#fbf7f0';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(shot.title, boxX + padX, boxY + 43);

  // Subtitle
  ctx.fillStyle = 'rgba(245, 235, 215, 0.90)';
  ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(shot.sub, boxX + padX, boxY + 63);
  ctx.restore();
}

// Synthesize warm soothing Indian acoustic ambient score (44100 Hz stereo Float32)
function synthesizeCalmKitchenAudio(durationSec, sampleRate = 44100) {
  const totalSamples = Math.floor(durationSec * sampleRate);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Warm D-major / Yaman-inspired peaceful pentatonic notes (D4, F#4, A4, B4, D5, E5)
  const notes = [293.66, 369.99, 440.00, 493.88, 587.33, 440.00, 369.99, 329.63];
  const noteInterval = 1.65;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const masterFade = smoothstep(0.0, 1.5, t) * (1 - smoothstep(durationSec - 2.5, durationSec, t));

    // Soft tanpura-like warm drone (D3 + A3 + D2 subtle octave)
    const drone =
      Math.sin(2 * Math.PI * 146.83 * t) * 0.055 +
      Math.sin(2 * Math.PI * 220.00 * t + 0.5) * 0.038 +
      Math.sin(2 * Math.PI * 293.66 * t + 1.1) * 0.022 +
      Math.sin(2 * Math.PI * 73.42 * t) * 0.030;

    // Gentle plucked acoustic melody chime every 1.65s
    const noteIdx = Math.floor(t / noteInterval);
    const localNoteT = t - noteIdx * noteInterval;
    const freq = notes[noteIdx % notes.length];
    const pluckEnv = Math.exp(-localNoteT * 2.4) * smoothstep(0.0, 0.025, localNoteT);
    const chime =
      (Math.sin(2 * Math.PI * freq * t) * 0.065 +
       Math.sin(2 * Math.PI * freq * 2 * t) * 0.014 * Math.exp(-localNoteT * 4.5)) *
      pluckEnv;

    // Subtle spatial stereo width
    const pan = Math.sin(noteIdx * 1.3) * 0.18;
    left[i] = (drone + chime * (0.88 - pan)) * masterFade;
    right[i] = (drone * 0.96 + chime * (0.88 + pan)) * masterFade;
  }
  return { left, right, sampleRate, totalSamples };
}

window.renderCommercialMp4 = async () => {
  const images = await Promise.all(SHOTS.map((s) => loadImage(s.url)));
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const w = 1280;
  const h = 720;
  const fps = 30;
  const durationSec = 55.0;
  const totalFrames = Math.round(durationSec * fps);
  const crossfadeSec = 0.75;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: w, height: h },
    audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 44100 },
    fastStart: 'in-memory',
  });

  let encErr = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { encErr = 'VideoEncoder: ' + String(e); },
  });
  videoEncoder.configure({
    codec: 'avc1.4d0028',
    width: w,
    height: h,
    bitrate: 4_200_000,
    framerate: fps,
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => { encErr = 'AudioEncoder: ' + String(e); },
  });
  audioEncoder.configure({
    codec: 'mp4a.40.2',
    sampleRate: 44100,
    numberOfChannels: 2,
    bitrate: 128_000,
  });

  // Encode stereo AAC audio track in 1024-sample chunks
  const { left, right, sampleRate, totalSamples } = synthesizeCalmKitchenAudio(durationSec, 44100);
  const chunkSamples = 1024;
  for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
    const count = Math.min(chunkSamples, totalSamples - offset);
    const planar = new Float32Array(count * 2);
    planar.set(left.subarray(offset, offset + count), 0);
    planar.set(right.subarray(offset, offset + count), count);
    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: count,
      numberOfChannels: 2,
      timestamp: Math.round((offset * 1_000_000) / sampleRate),
      data: planar,
    });
    audioEncoder.encode(audioData);
    audioData.close();
  }
  await audioEncoder.flush();

  // Render all 1650 video frames
  for (let i = 0; i < totalFrames; i++) {
    if (encErr) throw new Error(encErr);
    const tSec = i / fps;

    // Find active shot index
    let idx = 0;
    for (let k = 0; k < SHOTS.length; k++) {
      if (tSec >= SHOTS[k].start) idx = k;
    }
    const shot = SHOTS[idx];
    const shotDur = shot.end - shot.start;
    const localT = tSec - shot.start;
    const prog = easeInOutSine(localT / shotDur);

    ctx.fillStyle = '#1b1510';
    ctx.fillRect(0, 0, w, h);

    // Draw outgoing shot if within crossfade window at start of current shot
    if (idx > 0 && localT < crossfadeSec) {
      const prev = SHOTS[idx - 1];
      const prevDur = prev.end - prev.start;
      const prevLocal = tSec - prev.start;
      const prevProg = easeInOutSine(Math.min(1, prevLocal / prevDur));
      const prevZoom = prev.z0 + (prev.z1 - prev.z0) * prevProg;
      const prevX = prev.x0 + (prev.x1 - prev.x0) * prevProg;
      const prevY = prev.y0 + (prev.y1 - prev.y0) * prevProg;
      drawCoverImage(ctx, images[idx - 1], w, h, prevZoom, prevX, prevY, 1.0);
    }

    const curAlpha = idx > 0 && localT < crossfadeSec ? smoothstep(0, crossfadeSec, localT) : 1.0;
    const curZoom = shot.z0 + (shot.z1 - shot.z0) * prog;
    const curX = shot.x0 + (shot.x1 - shot.x0) * prog;
    const curY = shot.y0 + (shot.y1 - shot.y0) * prog;
    drawCoverImage(ctx, images[idx], w, h, curZoom, curX, curY, curAlpha);

    // Live atmospheric effects (steam / powder dust / sun rays)
    if (shot.fx === 'steam') {
      drawSteamWisps(ctx, w, h, tSec, 0.9);
    } else if (shot.fx === 'dust') {
      drawDustMotes(ctx, w, h, tSec, 0.85, 'rgba(255, 242, 205, ');
    }
    drawSunGlow(ctx, w, h, tSec);

    // Step indicator caption
    drawLowerThird(ctx, w, h, shot, localT, shotDur);

    if (i === 24) {
      const posterBlob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
      await fetch('/upload-poster', { method: 'POST', body: posterBlob });
    }

    const frame = new VideoFrame(canvas, {
      timestamp: Math.round((i * 1_000_000) / fps),
      duration: Math.round(1_000_000 / fps),
    });
    videoEncoder.encode(frame, { keyFrame: i % 30 === 0 });
    frame.close();

    if (i % 45 === 0 || i === totalFrames - 1) {
      await fetch('/progress?frame=' + i + '&of=' + totalFrames).catch(() => {});
    }
    if (videoEncoder.encodeQueueSize > 8) {
      let g = 0;
      while (videoEncoder.encodeQueueSize > 4 && !encErr && g < 200) {
        await new Promise((r) => setTimeout(r, 12));
        g++;
      }
    }
  }

  await videoEncoder.flush();
  muxer.finalize();
  if (encErr) throw new Error(encErr);

  const upRes = await fetch('/upload-mp4', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: muxer.target.buffer,
  });
  return await upRes.json();
};
</script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
    return;
  }
  if (req.url === '/mp4-muxer.mjs') {
    res.writeHead(200, { 'Content-Type': 'application/javascript' });
    res.end(muxerJs);
    return;
  }
  if (req.url?.startsWith('/shot/')) {
    const idx = Number(req.url.split('/')[2]);
    const shot = SHOTS[idx];
    if (!shot) {
      res.writeHead(404);
      res.end('Missing shot');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/jpeg' });
    fs.createReadStream(shot.file).pipe(res);
    return;
  }
  if (req.url?.startsWith('/progress')) {
    console.log(req.url);
    res.writeHead(200);
    res.end('ok');
    return;
  }
  if (req.method === 'POST' && req.url === '/upload-poster') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      fs.writeFileSync(outPosterPath, buf);
      console.log(`Saved thumbnail (${buf.length} bytes) -> ${outPosterPath}`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    return;
  }
  if (req.method === 'POST' && req.url === '/upload-mp4') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      fs.writeFileSync(outMp4Path, buf);
      console.log(`Saved preparation MP4 (${buf.length} bytes) -> ${outMp4Path}`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, bytes: buf.length }));
    });
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

async function getWsUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      return await new Promise((res, rej) => {
        http.get(`http://127.0.0.1:${cdpPort}/json`, (r) => {
          let d = '';
          r.on('data', (c) => (d += c));
          r.on('end', () => {
            const tabs = JSON.parse(d);
            if (tabs[0]?.webSocketDebuggerUrl) res(tabs[0].webSocketDebuggerUrl);
            else rej(new Error('no tab'));
          });
        }).on('error', rej);
      });
    } catch {
      await new Promise((r) => setTimeout(r, 350));
    }
  }
  throw new Error('CDP timeout');
}

server.listen(serverPort, '127.0.0.1', async () => {
  console.log(`Prep commercial server listening on 127.0.0.1:${serverPort}`);
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--no-sandbox',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${profDir}`,
    '--window-size=1280,720',
    'about:blank',
  ]);
  let ws;
  try {
    const wsUrl = await getWsUrl();
    ws = new WebSocket(wsUrl);
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) {
        const { res, rej } = pending.get(m.id);
        pending.delete(m.id);
        m.error ? rej(m.error) : res(m.result);
      }
    };
    const cmd = (method, params = {}) =>
      new Promise((res, rej) => {
        const mid = ++id;
        pending.set(mid, { res, rej });
        ws.send(JSON.stringify({ id: mid, method, params }));
      });
    await cmd('Page.enable');
    await cmd('Runtime.enable');
    await cmd('Page.navigate', { url: `http://127.0.0.1:${serverPort}/` });
    await new Promise((r) => setTimeout(r, 1000));
    console.log('Rendering 1650 frames (55s @ 30fps, 1280x720 H.264 + AAC)...');
    const result = await cmd('Runtime.evaluate', {
      expression: 'window.renderCommercialMp4()',
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('Render result:', JSON.stringify(result.result.value));
  } finally {
    ws?.close();
    chrome.kill();
    server.close();
    await new Promise((r) => setTimeout(r, 350));
    try {
      if (fs.existsSync(profDir)) fs.rmSync(profDir, { recursive: true, force: true });
    } catch {}
    process.exit(0);
  }
});
