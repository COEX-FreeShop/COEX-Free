// =====================================================================
//  Foto del producto: cargar (archivo, pegar, URL), quitar el fondo y recortar.
// =====================================================================
import { CONFIG } from './config.js';

const BG_REMOVAL = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
let contador = 1;

export function blobAImagen(blob) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(blob);
    const i = new Image();
    i.onload = () => { ok(i); };
    i.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer la imagen (formato no soportado).')); };
    i.src = url;
  });
}

// Baja la imagen a un tamaño razonable y la devuelve como canvas
export function aCanvas(img, max = 2000) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const s = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

// ---------- traer una imagen desde una dirección web ----------
export async function blobDesdeURL(url, scriptUrl) {
  url = url.trim();
  if (url.startsWith('data:')) return (await fetch(url)).blob();
  // 1) directo (funciona si el sitio permite CORS)
  try {
    const r = await fetch(url, { mode: 'cors' });
    if (r.ok) { const b = await r.blob(); if (b.type.startsWith('image/')) return b; }
  } catch (_) { /* sigue */ }
  // 2) a través del Apps Script (sin restricciones de CORS)
  const su = scriptUrl || CONFIG.SCRIPT_URL;
  if (!su) throw new Error('Ese sitio no deja descargar la imagen directamente. Copiá la imagen (no la dirección) y pegala, o descargala y subila. (Con el Apps Script configurado esto funciona solo.)');
  const r = await fetch(su + '?accion=imagen&url=' + encodeURIComponent(url));
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'No se pudo traer la imagen.');
  const bin = atob(j.data); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: j.mime || 'image/jpeg' });
}

// ---------- quitar fondo ----------
// a) Rápido: borra el fondo liso (blanco o de un color parejo) que toca los bordes
export function quitarFondoLiso(src, tolerancia = 38) {
  const c = aCanvas(src, 1800); const x = c.getContext('2d', { willReadFrequently: true });
  const { width: W, height: H } = c; const id = x.getImageData(0, 0, W, H); const d = id.data;
  // color de fondo = promedio de las 4 esquinas
  let r = 0, g = 0, b = 0;
  for (const [px, py] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]]) { const i = (py * W + px) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  r /= 4; g /= 4; b /= 4;
  const tol2 = tolerancia * tolerancia;
  const dist = i => { const dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b; return dr * dr + dg * dg + db * db; };
  const vis = new Uint8Array(W * H); const pila = [];
  const empuja = p => { if (!vis[p] && (d[p * 4 + 3] < 10 || dist(p * 4) <= tol2)) { vis[p] = 1; pila.push(p); } };
  for (let i = 0; i < W; i++) { empuja(i); empuja((H - 1) * W + i); }
  for (let j = 0; j < H; j++) { empuja(j * W); empuja(j * W + W - 1); }
  while (pila.length) {
    const p = pila.pop(); const px = p % W, py = (p / W) | 0;
    if (px > 0) empuja(p - 1); if (px < W - 1) empuja(p + 1);
    if (py > 0) empuja(p - W); if (py < H - 1) empuja(p + W);
  }
  // borde suave: los píxeles del producto pegados al fondo quedan semitransparentes según su parecido al fondo
  for (let p = 0; p < W * H; p++) {
    if (vis[p]) { d[p * 4 + 3] = 0; continue; }
    const px = p % W, py = (p / W) | 0;
    const vecino = (px > 0 && vis[p - 1]) || (px < W - 1 && vis[p + 1]) || (py > 0 && vis[p - W]) || (py < H - 1 && vis[p + W]);
    if (vecino) { const k = Math.min(1, Math.sqrt(dist(p * 4)) / (tolerancia * 2.2)); d[p * 4 + 3] = Math.round(d[p * 4 + 3] * (0.35 + 0.65 * k)); }
  }
  x.putImageData(id, 0, 0);
  return c;
}

// b) Inteligencia artificial (corre en el navegador; la primera vez descarga el modelo, ~40 MB)
export async function quitarFondoIA(src, progreso) {
  const { removeBackground } = await import(BG_REMOVAL);
  const c = aCanvas(src, 1600);
  const entrada = await new Promise(ok => c.toBlob(ok, 'image/png'));
  const salida = await removeBackground(entrada, {
    model: 'isnet_fp16',
    output: { format: 'image/png' },
    progress: (clave, actual, total) => progreso && progreso(clave.startsWith('fetch') ? `Descargando modelo… ${Math.round(100 * actual / Math.max(total, 1))} %` : 'Recortando producto…'),
  });
  return aCanvas(await blobAImagen(salida), 2000);
}

// ---------- recorte al contorno del producto ----------
export function recortar(c, margen = 4) {
  const x = c.getContext('2d', { willReadFrequently: true });
  const { width: W, height: H } = c; const d = x.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    if (d[(y * W + xx) * 4 + 3] > 16) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return c; // vacío: lo dejo como está
  x0 = Math.max(0, x0 - margen); y0 = Math.max(0, y0 - margen); x1 = Math.min(W - 1, x1 + margen); y1 = Math.min(H - 1, y1 + margen);
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  o.__id = contador++;
  return o;
}

export function marcar(c) { c.__id = contador++; return c; }

export function buscarEnGoogle(texto) {
  const q = (texto || '').trim() + ' png fondo blanco';
  window.open('https://www.google.com/search?tbm=isch&tbs=isz:l&q=' + encodeURIComponent(q), '_blank', 'noopener');
}
