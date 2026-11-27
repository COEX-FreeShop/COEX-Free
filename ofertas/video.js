// =====================================================================
//  Video de 15 s, 16:9 (1920 × 1080, 30 cuadros/s) en MP4 (H.264).
//  Usa WebCodecs (Chrome, Edge, Safari 16.4+, Firefox 130+) y, si no hay,
//  graba el canvas en tiempo real con MediaRecorder.
// =====================================================================
import { dibujar, DURACION } from './render.js';

const MUXER = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.1/+esm';
export const VW = 1920, VH = 1080, FPS = 30;

async function codecH264() {
  if (!('VideoEncoder' in window)) return null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const cfg = { codec, width: VW, height: VH, bitrate: 8_000_000, framerate: FPS, avc: { format: 'avc' } };
    try { const s = await VideoEncoder.isConfigSupported(cfg); if (s.supported) return cfg; } catch (_) { }
  }
  return null;
}

export async function generarVideo(datos, producto, progreso = () => { }) {
  const cv = document.createElement('canvas'); cv.width = VW; cv.height = VH;
  const ctx = cv.getContext('2d', { alpha: false });
  const N = DURACION * FPS;
  const cfg = await codecH264();

  if (cfg) {
    const { Muxer, ArrayBufferTarget } = await import(MUXER);
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: VW, height: VH, frameRate: FPS }, fastStart: 'in-memory' });
    let error = null;
    const enc = new VideoEncoder({ output: (ch, meta) => muxer.addVideoChunk(ch, meta), error: e => { error = e; } });
    enc.configure(cfg);
    for (let i = 0; i < N; i++) {
      if (error) throw error;
      dibujar(ctx, datos, 'pantalla', i / FPS, producto);
      const fr = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(fr, { keyFrame: i % (FPS * 2) === 0 });
      fr.close();
      while (enc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4));
      if (i % 10 === 0) { progreso(i / N); await new Promise(r => setTimeout(r, 0)); }
    }
    await enc.flush(); enc.close(); muxer.finalize();
    progreso(1);
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // Plan B: grabación en tiempo real (tarda 15 s)
  const tipos = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = tipos.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!mime) throw new Error('Este navegador no puede generar video. Probá con Chrome o Edge actualizados.');
  const stream = cv.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const partes = []; rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const fin = new Promise(r => rec.onstop = r);
  rec.start(250);
  const t0 = performance.now();
  await new Promise(ok => {
    const paso = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= DURACION) { ok(); return; }
      dibujar(ctx, datos, 'pantalla', t, producto); progreso(t / DURACION);
      requestAnimationFrame(paso);
    };
    paso();
  });
  rec.stop(); await fin; progreso(1);
  return new Blob(partes, { type: mime.split(';')[0] });
}
