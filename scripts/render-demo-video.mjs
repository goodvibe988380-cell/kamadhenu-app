import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outVideoDir = path.join(projectRoot, 'public', 'videos');
const outMp4Path = path.join(outVideoDir, 'kamadhenu-junnu-demo.mp4');
const outPosterPath = path.join(outVideoDir, 'kamadhenu-junnu-poster.jpg');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const muxerPath = path.join(projectRoot, 'node_modules', 'mp4-muxer', 'build', 'mp4-muxer.mjs');
const renderUrl = process.env.RENDER_URL || 'http://127.0.0.1:5174/render-video.html';

fs.mkdirSync(outVideoDir, { recursive: true });
const muxerJs = fs.readFileSync(muxerPath, 'utf8');

const serverPort = 9878;
const cdpPort = 9229;
const profDir = path.join(os.tmpdir(), `kamadhenu-render-${Date.now()}`);

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/mp4-muxer.mjs') {
    res.writeHead(200, { 'Content-Type': 'application/javascript' });
    res.end(muxerJs);
    return;
  }

  if (req.method === 'GET' && req.url?.startsWith('/progress')) {
    console.log(req.url);
    res.writeHead(200);
    res.end('ok');
    return;
  }

  if (req.method === 'POST' && req.url === '/upload-mp4') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      fs.writeFileSync(outMp4Path, buf);
      console.log(`Saved MP4 (${buf.length} bytes) -> ${outMp4Path}`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, bytes: buf.length }));
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/upload-poster') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      fs.writeFileSync(outPosterPath, buf);
      console.log(`Saved poster (${buf.length} bytes) -> ${outPosterPath}`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, bytes: buf.length }));
    });
    return;
  }

  if (req.url === '/test-video.mp4') {
    const stat = fs.statSync(outMp4Path);
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': stat.size });
    fs.createReadStream(outMp4Path).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

async function getWsUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const url = await new Promise((res, rej) => {
        http.get(`http://127.0.0.1:${cdpPort}/json`, (r) => {
          let d = '';
          r.on('data', (c) => (d += c));
          r.on('end', () => {
            const tabs = JSON.parse(d);
            if (tabs[0]?.webSocketDebuggerUrl) res(tabs[0].webSocketDebuggerUrl);
            else rej(new Error('No CDP tab'));
          });
        }).on('error', rej);
      });
      return url;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw new Error('Timed out waiting for Chrome CDP');
}

server.listen(serverPort, '127.0.0.1', async () => {
  console.log(`Render upload server listening on 127.0.0.1:${serverPort}`);
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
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
    await cmd('Page.navigate', { url: renderUrl });

    for (let i = 0; i < 60; i++) {
      const r = await cmd('Runtime.evaluate', {
        expression: 'Boolean(window.__renderReady)',
        returnByValue: true,
      });
      if (r.result.value) break;
      await new Promise((res) => setTimeout(res, 250));
    }

    console.log('3D scene ready. Encoding 780 frames (26s @ 30fps, 1280x720 H.264)...');
    const encodeResult = await cmd('Runtime.evaluate', {
      expression: `(async () => {
        const { Muxer, ArrayBufferTarget } = await import('http://127.0.0.1:${serverPort}/mp4-muxer.mjs');
        const canvas = window.__getCanvas();
        if (!canvas) throw new Error('Canvas missing');
        const fps = 30;
        const durationSec = 26.0;
        const totalFrames = Math.round(durationSec * fps);

        const muxer = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: 'avc', width: 1280, height: 720 },
          fastStart: 'in-memory',
        });

        let encErr = null;
        const encoder = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (err) => { encErr = String(err); },
        });
        encoder.configure({
          codec: 'avc1.4d0028',
          width: 1280,
          height: 720,
          bitrate: 3_600_000,
          framerate: fps,
        });

        for (let i = 0; i < totalFrames; i++) {
          if (encErr) throw new Error(encErr);
          const tSec = i / fps;
          window.__renderFrameAt(tSec, durationSec);

          if (i === 18) {
            const posterBlob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.90));
            await fetch('http://127.0.0.1:${serverPort}/upload-poster', {
              method: 'POST',
              body: posterBlob,
            });
          }

          const ts = Math.round((i * 1_000_000) / fps);
          const dur = Math.round(1_000_000 / fps);
          const frame = new VideoFrame(canvas, { timestamp: ts, duration: dur });
          encoder.encode(frame, { keyFrame: i % 30 === 0 });
          frame.close();

          if (i % 30 === 0 || i === totalFrames - 1) {
            await fetch('http://127.0.0.1:${serverPort}/progress?frame=' + i + '&q=' + encoder.encodeQueueSize).catch(() => {});
          }
          if (encoder.encodeQueueSize > 8) {
            let guard = 0;
            while (encoder.encodeQueueSize > 4 && !encErr && guard < 200) {
              await new Promise((r) => setTimeout(r, 15));
              guard++;
            }
          }
        }

        await encoder.flush();
        muxer.finalize();
        if (encErr) throw new Error(encErr);

        const buf = muxer.target.buffer;
        const upRes = await fetch('http://127.0.0.1:${serverPort}/upload-mp4', {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: buf,
        });
        return await upRes.json();
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });

    console.log('Encode upload response:', JSON.stringify(encodeResult.result.value));

    // Verify rendered MP4 playback & seeking inside a real <video> element
    const verifyRes = await cmd('Runtime.evaluate', {
      expression: [
        'new Promise((resolve) => {',
        '  const v = document.createElement("video");',
        '  v.muted = true;',
        '  v.playsInline = true;',
        '  v.onloadeddata = () => {',
        '    v.currentTime = 6.4;',
        '  };',
        '  v.onseeked = () => {',
        '    resolve({',
        '      duration: v.duration,',
        '      videoWidth: v.videoWidth,',
        '      videoHeight: v.videoHeight,',
        '      seekedTo: v.currentTime,',
        '      readyState: v.readyState,',
        '    });',
        '  };',
        '  v.onerror = () => resolve({ error: (v.error && v.error.message) || "video error" });',
        '  v.src = "http://127.0.0.1:' + serverPort + '/test-video.mp4";',
        '})',
      ].join('\n'),
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('MP4 playback verification:', JSON.stringify(verifyRes.result.value));
  } finally {
    ws?.close();
    chrome.kill();
    server.close();
    await new Promise((r) => setTimeout(r, 350));
    try {
      if (fs.existsSync(profDir)) fs.rmSync(profDir, { recursive: true, force: true });
    } catch {
      // Ignore locked temp Chrome files on Windows exit
    }
    process.exit(0);
  }
});
