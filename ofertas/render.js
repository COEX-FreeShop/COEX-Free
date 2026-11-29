// =====================================================================
//  Motor de dibujo de las tarjetas de oferta.
//  Todas las medidas están en píxeles del PSD original
//  ("Plantilla Ofertas_PANTALLAS_Colonia express.psd", mesa 5775 × 3247).
//  El mismo dibujo se usa para la vista previa, el PDF 10×15 y el video.
// =====================================================================

export const DW = 5775;            // ancho de la mesa de trabajo
export const FORMATOS = {
  pantalla: { h: 3247, oy: 0 },    // 16:9 (pantallas / video)
  impresion: { h: 3850, oy: 302 }, // 3:2  (tarjeta 15 × 10 cm), mismo diseño con más aire arriba y abajo
};
const AZUL = '#325A9D';
const ROJO = '#C53030';
const BLANCO = '#FFFFFF';
const FONDO_Y = -302, FONDO_H = 3850, FONDO_ESC = 0.4; // cómo está exportado fondo.jpg / textura.jpg

// Espacio reservado para la foto del producto (la botella original mide 886 × 2771 en x 1038, y 192)
export const CAJA_FOTO = { cx: 1480, base: 2965, w: 1360, h: 2775 };

// ---------- recursos ----------
const R = {};
function cargarImg(src) {
  return new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
}
export async function cargarRecursos(base = 'assets/') {
  const [fondo, textura, bolsa, logo, logoBlanco] = await Promise.all(
    ['fondo.jpg', 'textura.jpg', 'bolsa.png', 'logo.png', 'logo-blanco.png'].map(f => cargarImg(base + f)));
  Object.assign(R, { fondo, textura, bolsa, logo, logoBlanco });
  const fantasie = new FontFace('Fantasie', `url(${base}Fantasie.otf)`);
  document.fonts.add(await fantasie.load());
  await Promise.all(['400', '500', '700', '800', '900'].map(w => document.fonts.load(`${w} 100px Montserrat`)));
  await document.fonts.load('italic 800 100px Montserrat');
  return R;
}
export function ejemploProducto(base = 'assets/') { return cargarImg(base + 'ejemplo-producto.png'); }

// ---------- texto ----------
const medidor = document.createElement('canvas').getContext('2d');
const fuente = (w, px) => `${w} ${px}px Montserrat, Arial, sans-serif`;
const cacheBase = new Map();
// Línea de base calculada para que el texto de referencia ocupe exactamente la caja que tenía en el PSD
function lineaBase(e) {
  const k = `${e.w}|${e.px}|${e.ref}|${e.b}`;
  if (!cacheBase.has(k)) {
    medidor.font = fuente(e.w, e.px);
    cacheBase.set(k, e.b - medidor.measureText(e.ref).actualBoundingBoxDescent);
  }
  return cacheBase.get(k);
}
function ancho(ctx, s, e, px) {
  ctx.font = fuente(e.w, px);
  if (!e.track) return ctx.measureText(s).width;
  const cs = [...s];
  let t = 0; for (const c of cs) t += ctx.measureText(c).width;
  return t + (e.track / 1000) * px * Math.max(0, cs.length - 1);
}
function escribir(ctx, s, e, px, x, y) { // x = borde izquierdo
  ctx.font = fuente(e.w, px); ctx.fillStyle = e.color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  if (!e.track) { ctx.fillText(s, x, y); return; }
  for (const c of s) { ctx.fillText(c, x, y); x += ctx.measureText(c).width + (e.track / 1000) * px; }
}
// Dibuja una fila de textos centrada en cx; si no entra en maxW, achica todo parejo y mantiene el centro vertical
function fila(ctx, partes, cx, maxW, gap = 0) {
  const total = partes.reduce((a, p) => a + ancho(ctx, p.s, p.e, p.e.px), 0) + gap * (partes.length - 1);
  const f = Math.min(1, maxW / Math.max(total, 1));
  let x = cx - (total * f) / 2;
  for (const p of partes) {
    const px = p.e.px * f;
    const y = lineaBase(p.e) - 0.36 * (p.e.px - px); // compensa para que quede centrado verticalmente
    escribir(ctx, p.s, p.e, px, x, y);
    const w = ancho(ctx, p.s, p.e, px);
    if (p.tachar && p.s) tachar(ctx, x, y, w, px);
    x += w + gap * f;
  }
}
// Título: si es muy largo para una línea, lo parte en dos (la segunda queda donde estaba la original)
function titulo(ctx, s, e, cx, maxW) {
  const w1 = ancho(ctx, s, e, e.px);
  const palabras = s.split(/\s+/);
  if (w1 <= maxW / 0.8 || palabras.length < 2) { fila(ctx, [{ s, e }], cx, maxW); return; }
  let mejor = null;
  for (let i = 1; i < palabras.length; i++) {
    const a = palabras.slice(0, i).join(' '), b = palabras.slice(i).join(' ');
    const m = Math.max(ancho(ctx, a, e, e.px), ancho(ctx, b, e, e.px));
    if (!mejor || m < mejor.m) mejor = { a, b, m };
  }
  const px = Math.min(e.px * 0.74, e.px * maxW / mejor.m);
  const base = lineaBase(e);
  escribir(ctx, mejor.b, e, px, cx - ancho(ctx, mejor.b, e, px) / 2, base);
  escribir(ctx, mejor.a, e, px, cx - ancho(ctx, mejor.a, e, px) / 2, base - px * 1.08);
}
// Tachado rojo, apenas inclinado, como en los carteles de referencia
function tachar(ctx, x, y, w, px) {
  const ext = px * 0.08, yc = y - px * 0.36;
  ctx.save(); ctx.strokeStyle = ROJO; ctx.lineWidth = px * 0.075; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - ext, yc + px * 0.1); ctx.lineTo(x + w + ext, yc - px * 0.1); ctx.stroke();
  ctx.restore();
}
// Texto libre centrado en una caja (cx, cy): una línea, o dos si así entra más grande
function textoEnCaja(ctx, s, e, cx, cy, maxW, maxH) {
  const prueba = lineas => {
    const w = Math.max(...lineas.map(l => ancho(ctx, l, e, e.px)));
    const alto = e.px * 0.72 + (lineas.length - 1) * e.px * 1.05;
    return { lineas, px: e.px * Math.min(1, maxW / w, maxH / alto) };
  };
  let mejor = prueba([s]);
  const i = s.lastIndexOf(' ');
  if (i > 0) { const dos = prueba([s.slice(0, i), s.slice(i + 1)]); if (dos.px > mejor.px * 1.15) mejor = dos; }
  const { lineas, px } = mejor, n = lineas.length;
  const y0 = cy + px * 0.36 - (n - 1) * px * 1.05 / 2;
  lineas.forEach((l, j) => escribir(ctx, l, e, px, cx - ancho(ctx, l, e, px) / 2, y0 + j * px * 1.05));
}
const up = s => (s || '').toString().toUpperCase().trim();
const precio = (mon, v) => { v = (v ?? '').toString().trim(); return v ? `${up(mon)} ${v}`.trim() : ''; };

// ---------- formas ----------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function caja(ctx, b) {
  rr(ctx, b.x, b.y, b.w, b.h, b.r);
  if (b.fill) { ctx.fillStyle = b.fill; ctx.fill(); }
  if (b.stroke) { ctx.lineWidth = b.lw || 7; ctx.strokeStyle = b.stroke; ctx.stroke(); }
}

// ---------- estilos de texto (medidos del PSD) ----------
const E = {
  titulo:  { w: 700, px: 359.6, color: AZUL, ref: 'BUFFALO TRACE', b: 951 },
  sub:     { w: 400, px: 294.4, color: AZUL, ref: 'BOURBON 1L', b: 1320 },
  // Plantilla 1 — Antes / Oferta
  a_rot:   { w: 400, px: 169.7, color: AZUL, track: -25, ref: 'ANTES', b: 1854 },
  a_pre:   { w: 700, px: 287.5, color: AZUL, ref: 'U$S 34', b: 1964 },
  o_rot:   { w: 900, px: 207.7, color: BLANCO, track: -25, ref: 'OFERTA', b: 2433 },
  o_pre:   { w: 700, px: 287.5, color: BLANCO, ref: 'U$S 28', b: 2492 },
  // Plantilla 2 — Oferta destacada
  d_arot:  { w: 400, px: 125.3, color: AZUL, track: 400, ref: 'ANTES', b: 1662 },
  d_apre:  { w: 800, px: 212.3, color: AZUL, ref: 'U$S 34', b: 1905 },
  d_orot:  { w: 700, px: 259.0, color: BLANCO, track: 140, ref: 'OFERTA', b: 1921 },
  d_opre:  { w: 900, px: 537.6, color: BLANCO, ref: 'U$S 28', b: 2514 },
  // Plantilla 3 — Promo por cantidad
  c_uni:   { w: 700, px: 244.8, color: AZUL, ref: 'UNIDAD U$S 8', b: 1744 },
  c_cant:  { w: 900, px: 282.2, color: BLANCO, track: -25, ref: '2X', b: 2161 },
  c_pre:   { w: 900, px: 282.2, color: BLANCO, ref: 'U$S 12', b: 2514 },
  // Mecánica de la promo (3x2, 4x3, 2x25% OFF…) y "antes" debajo del recuadro rojo
  mec:     { w: 900, px: 400, color: AZUL },
  m_orot:  { w: 700, px: 215, color: BLANCO, track: 140, ref: 'OFERTA', b: 1800 },
  m_opre:  { w: 900, px: 445, color: BLANCO, ref: 'U$S 28', b: 2255 },
  m_arot:  { w: 500, px: 190, color: AZUL, ref: 'ANTES', b: 2600 },
  m_apre:  { w: 800, px: 215, color: AZUL, ref: 'U$S 68', b: 2600 },
};
// Leyenda al pie (itálica, a la izquierda del logo)
const PIE = { px: 150, color: AZUL, cx: 3000, maxW: 3500, b: 3080 };

// ---------- animación ----------
// t = null -> imagen fija. t en segundos -> cuadro del video de 15 s.
export const DURACION = 15;
const clamp = v => Math.max(0, Math.min(1, v));
const easeOut = p => 1 - Math.pow(1 - p, 3);
const easeBack = p => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
function an(t, key) {
  const id = { a: 1, dx: 0, dy: 0, s: 1 };
  if (t == null) return id;
  const P = (ini, dur) => clamp((t - ini) / dur);
  const salida = 1; // la tarjeta se tapa con el cierre azul (ver dibujarCierre)
  const pulso = (p0) => { const p = P(p0, 0.7); return 1 + 0.06 * Math.sin(Math.PI * p); };
  let o;
  switch (key) {
    case 'producto': { const p = easeOut(P(0.2, 1.1)); o = { a: p, dy: (1 - p) * 500 + Math.sin(t * 2 * Math.PI / 5) * 22, s: 1 }; break; }
    case 'bolsa':    { const p = easeBack(P(0.3, 0.7)); o = { a: clamp(p), dy: (1 - p) * -250, s: 1 }; break; }
    case 'logo':     { const p = easeOut(P(1.0, 0.8)); o = { a: p, dx: (1 - p) * 200, s: 1 }; break; }
    case 'titulo':   { const p = easeOut(P(0.7, 0.8)); o = { a: p, dx: (1 - p) * 450, s: 1 }; break; }
    case 'sub':      { const p = easeOut(P(0.95, 0.8)); o = { a: p, dx: (1 - p) * 450, s: 1 }; break; }
    case 'caja1':    { const p = easeBack(P(1.5, 0.6)); o = { a: clamp(P(1.5, 0.3)), s: 0.6 + 0.4 * p }; break; }
    case 'pie':      { const p = easeOut(P(2.6, 0.8)); o = { a: p, dy: (1 - p) * 120, s: 1 }; break; }
    case 'caja3':    { const p = easeBack(P(2.6, 0.6)); o = { a: clamp(P(2.6, 0.25)), s: (0.4 + 0.6 * p) * pulso(5.4) * pulso(9.0), rot: 0 }; break; }
    case 'caja2':    { const p = easeBack(P(2.0, 0.7)); o = { a: clamp(P(2.0, 0.3)), s: (0.5 + 0.5 * p) * pulso(4.6) * pulso(8.2) }; break; }
    default:
      if (key.startsWith('promo')) {
        const i = +key.slice(5), ini = 2.0 + i * 0.3;
        const p = easeBack(P(ini, 0.6));
        o = { a: clamp(P(ini, 0.25)), s: (0.5 + 0.5 * p) * pulso(4.6 + i * 0.35) * pulso(8.2 + i * 0.35) };
      } else o = id;
  }
  o = { ...id, ...o };
  o.a *= salida;
  return o;
}
function capa(ctx, A, cx, cy, fn) {
  if (A.a <= 0.001) return;
  ctx.save(); ctx.globalAlpha *= A.a;
  ctx.translate(cx + A.dx, cy + A.dy); ctx.scale(A.s, A.s); ctx.translate(-cx, -cy);
  fn(); ctx.restore();
}

// ---------- producto (con la textura de papel encima, como en el PSD) ----------
export function ubicarProducto(img, foto) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.min(CAJA_FOTO.w / iw, CAJA_FOTO.h / ih) * (foto.zoom || 1);
  const w = iw * s, h = ih * s;
  return { x: CAJA_FOTO.cx - w / 2 + (foto.dx || 0), y: CAJA_FOTO.base - h + (foto.dy || 0), w, h };
}
const cacheProd = { key: null, cv: null };
function capaProducto(img, foto, k) {
  const r = ubicarProducto(img, foto);
  const key = [img.__id, r.x, r.y, r.w, r.h, k].join('|');
  if (cacheProd.key === key) return { cv: cacheProd.cv, r };
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(r.w * k)); cv.height = Math.max(1, Math.round(r.h * k));
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  c.drawImage(img, 0, 0, cv.width, cv.height);
  // "Shade" (multiplicar 79 %) recortado a la silueta del producto
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.788;
  c.drawImage(R.textura, r.x * FONDO_ESC, (r.y - FONDO_Y) * FONDO_ESC, r.w * FONDO_ESC, r.h * FONDO_ESC, 0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'destination-in'; c.globalAlpha = 1;
  c.drawImage(img, 0, 0, cv.width, cv.height);
  cacheProd.key = key; cacheProd.cv = cv;
  return { cv, r };
}

// ---------- dibujo principal ----------
/**
 * @param ctx      contexto 2D del canvas destino
 * @param d        datos de la oferta (ver app.js)
 * @param formato  'pantalla' (16:9) o 'impresion' (3:2)
 * @param t        segundo del video, o null para imagen fija
 */
export function dibujar(ctx, d, formato = 'pantalla', t = null, producto = null) {
  const F = FORMATOS[formato];
  const k = ctx.canvas.width / DW;
  ctx.save();
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.imageSmoothingQuality = 'high';

  // Fondo (con un acercamiento muy lento en el video)
  ctx.save();
  ctx.translate(0, F.oy);
  if (t != null) { const z = 1.05 - 0.05 * easeOut(clamp(t / DURACION)); ctx.translate(DW / 2, 1624); ctx.scale(z, z); ctx.translate(-DW / 2, -1624); }
  ctx.drawImage(R.fondo, 0, FONDO_Y, DW, FONDO_H);
  ctx.restore();

  // Íconos fijos a las esquinas
  capa(ctx, an(t, 'bolsa'), 576, 320, () => ctx.drawImage(R.bolsa, 365, 108, 422, 423));
  const ly = F.h - 3247 + 2842;
  capa(ctx, an(t, 'logo'), 5263, ly + 166, () => {
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(R.logo, 4869, ly, 788, 333);
  });

  ctx.translate(0, F.oy);

  // Producto
  if (producto) {
    const { cv, r } = capaProducto(producto, d.foto || {}, k);
    capa(ctx, an(t, 'producto'), r.x + r.w / 2, r.y + r.h, () => ctx.drawImage(cv, r.x, r.y, r.w, r.h));
  }

  // Textos
  capa(ctx, an(t, 'titulo'), 3723, 820, () => titulo(ctx, up(d.titulo), E.titulo, 3723, 3450));
  capa(ctx, an(t, 'sub'), 3731, 1215, () => fila(ctx, [{ s: up(d.sub), e: E.sub }], 3731, 3450));

  const P = d.plantilla;
  if (P === 'antes') {
    const b1 = { x: 2595, y: 1579, w: 2278, h: 485, r: 20, stroke: AZUL, lw: 7 };
    const b2 = { x: 2598, y: 2112, w: 2274, h: 480, r: 20, fill: ROJO };
    const mec = (d.mecanica || '').trim();
    // con mecánica, un recuadro blanco pisa el borde izquierdo del rojo y el texto del rojo se corre a la derecha
    let b3 = null, ox = 3659, ow = b2.w - 160;
    if (mec) {
      const w3 = Math.max(600, Math.min(1150, ancho(ctx, mec, E.mec, 330) + 150));
      b3 = { x: 2030, y: 2060, w: w3, h: 584, r: 22, fill: BLANCO, stroke: AZUL, lw: 7 };
      const izq = b3.x + b3.w + 40, der = b2.x + b2.w - 70;
      ox = (izq + der) / 2; ow = der - izq;
    }
    capa(ctx, an(t, 'caja1'), b1.x + b1.w / 2, b1.y + b1.h / 2, () => {
      caja(ctx, b1);
      fila(ctx, [{ s: up(d.rotAntes), e: E.a_rot }, { s: precio(d.moneda, d.antes), e: E.a_pre, tachar: d.tachar }], 3748, b1.w - 160, 178);
    });
    capa(ctx, an(t, 'caja2'), b2.x + b2.w / 2, b2.y + b2.h / 2, () => {
      caja(ctx, b2);
      fila(ctx, [{ s: up(d.rotOferta), e: E.o_rot }, { s: precio(d.moneda, d.oferta), e: E.o_pre }], ox, ow, 111);
    });
    if (b3) capa(ctx, an(t, 'caja3'), b3.x + b3.w / 2, b3.y + b3.h / 2, () => {
      caja(ctx, b3);
      textoEnCaja(ctx, mec, E.mec, b3.x + b3.w / 2, b3.y + b3.h / 2, b3.w - 110, b3.h - 150);
    });
  } else if (P === 'destacada') {
    const mec = (d.mecanica || '').trim();
    const b1 = { x: 2146, y: 1443, w: 1017, h: 558, r: 22, fill: BLANCO, stroke: AZUL, lw: 6 };
    const b2 = { x: 2743, y: 1526, w: 2420, h: 1107, r: 92, fill: ROJO };
    if (mec) {
      // como en los carteles de referencia: la mecánica va en el recuadro blanco y el "antes" debajo del rojo
      const b2m = { ...b2, h: 840, r: 80 };
      capa(ctx, an(t, 'caja2'), b2m.x + b2m.w / 2, b2m.y + b2m.h / 2, () => {
        caja(ctx, b2m);
        fila(ctx, [{ s: up(d.rotOferta), e: E.m_orot }], 3979, b2m.w - 200);
        fila(ctx, [{ s: precio(d.moneda, d.oferta), e: E.m_opre }], 3982, b2m.w - 180);
      });
      capa(ctx, an(t, 'caja1'), b1.x + b1.w / 2, b1.y + b1.h / 2, () => {
        caja(ctx, b1);
        textoEnCaja(ctx, mec, E.mec, b1.x + b1.w / 2, b1.y + b1.h / 2, b1.w - 110, b1.h - 140);
      });
      const pa = precio(d.moneda, d.antes);
      if (pa) capa(ctx, an(t, 'caja3'), 3953, 2530, () =>
        fila(ctx, [{ s: up(d.rotAntes), e: E.m_arot }, { s: pa, e: E.m_apre, tachar: d.tachar }], 3953, 2300, 60));
    } else {
    // en el PSD el recuadro blanco ("antes") va por encima del rojo
    capa(ctx, an(t, 'caja2'), b2.x + b2.w / 2, b2.y + b2.h / 2, () => {
      caja(ctx, b2);
      fila(ctx, [{ s: up(d.rotOferta), e: E.d_orot }], 3979, b2.w - 200);
      fila(ctx, [{ s: precio(d.moneda, d.oferta), e: E.d_opre }], 3982, b2.w - 180);
    });
    capa(ctx, an(t, 'caja1'), b1.x + b1.w / 2, b1.y + b1.h / 2, () => {
      caja(ctx, b1);
      fila(ctx, [{ s: up(d.rotAntes), e: E.d_arot }], 2654, b1.w - 120);
      fila(ctx, [{ s: precio(d.moneda, d.antes), e: E.d_apre, tachar: d.tachar }], 2659, b1.w - 120);
    });
    }
  } else if (P === 'cantidad') {
    const b1 = { x: 2782, y: 1419, w: 2116, h: 411, r: 20, stroke: AZUL, lw: 8 };
    capa(ctx, an(t, 'caja1'), b1.x + b1.w / 2, b1.y + b1.h / 2, () => {
      caja(ctx, b1);
      const pu = precio(d.moneda, d.unidad);
      fila(ctx, [{ s: up(d.rotUnidad), e: E.c_uni }, { s: pu, e: E.c_uni, tachar: d.tachar }].filter(p => p.s), 3851, b1.w - 140, 70);
    });
    const promos = (d.promos || []).filter(p => (p.q || '').toString().trim() || (p.p || '').toString().trim());
    const n = Math.max(1, Math.min(4, promos.length));
    const x0 = 2134, x1 = 5567, gap = 127;
    const w = (x1 - x0 - gap * (n - 1)) / n;
    promos.slice(0, 4).forEach((p, i) => {
      const b = { x: x0 + i * (w + gap), y: 1887, w, h: 658, r: 20, fill: ROJO };
      const cx = b.x + w / 2;
      capa(ctx, an(t, 'promo' + i), cx, b.y + b.h / 2, () => {
        caja(ctx, b);
        const q = up(p.q); const qq = /^\d+$/.test(q) ? q + 'X' : q;
        fila(ctx, [{ s: qq, e: E.c_cant }], cx, w - 90);
        fila(ctx, [{ s: precio(d.moneda, p.p), e: E.c_pre }], cx, w - 70);
      });
    });
  }

  ctx.restore();

  // Leyenda al pie (todas las plantillas), pegada abajo como el logo
  const pie = (d.pie || '').trim();
  if (pie) {
    ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0);
    capa(ctx, an(t, 'pie'), PIE.cx, F.h - 3247 + PIE.b, () => {
      let px = PIE.px; ctx.font = `italic 800 ${px}px Montserrat, Arial, sans-serif`;
      px *= Math.min(1, PIE.maxW / ctx.measureText(pie).width);
      ctx.font = `italic 800 ${px}px Montserrat, Arial, sans-serif`;
      ctx.fillStyle = PIE.color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(pie, PIE.cx, F.h - 3247 + PIE.b);
    });
    ctx.restore();
  }

  // Marco rojo (siempre en los bordes del formato)
  ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = ROJO; const m = 38;
  ctx.fillRect(0, 0, DW, m); ctx.fillRect(0, F.h - m, DW, m);
  ctx.fillRect(0, 0, m, F.h); ctx.fillRect(DW - m, 0, m, F.h);
  ctx.restore();

  if (t != null && t >= CIERRE) dibujarCierre(ctx, t, F, k);
}

// ---------- cierre del video: fondo azul, leyenda, logo y "La mejor forma de cruzar" ----------
export const CIERRE = 10.6;           // segundo en que empieza la cortina azul
const AZUL_MARCA = '#0158A1';
const LEYENDA = ['Encontrá esta y más ofertas', 'en el Free Shop'];
function dibujarCierre(ctx, t, F, k) {
  const P = (ini, dur) => clamp((t - ini) / dur);
  const H = F.h, cy = H / 2 - 90;
  ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0);

  // cortina: franja roja que barre y deja el azul detrás (inclinada como las franjas de la gráfica)
  const p = P(CIERRE, 0.75), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const inc = 900, x = -inc - 400 + e * (DW + 2 * inc + 400);
  const banda = (x0, color) => { ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(x0 + inc, 0); ctx.lineTo(x0, H); ctx.lineTo(-10, H); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };
  banda(x + 260, ROJO);
  banda(x, AZUL_MARCA);

  const blanco = '#fff';
  const aparece = (ini, dur, fn, dy = 120) => {
    const q = easeOut(P(ini, dur)); if (q <= 0) return;
    ctx.save(); ctx.globalAlpha = q; ctx.translate(0, (1 - q) * dy); fn(q); ctx.restore();
  };

  // leyenda
  aparece(11.35, 0.7, () => {
    ctx.fillStyle = blanco; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = fuente(500, 250); ctx.fillText(LEYENDA[0], DW / 2, cy - 820);
    ctx.font = fuente(800, 250); ctx.fillText(LEYENDA[1], DW / 2, cy - 500);
  });

  // logo centrado y debajo "La mejor forma de cruzar" en una línea, centrada
  const logoH = 620, logoW = logoH * R.logoBlanco.width / R.logoBlanco.height, logoY = cy + 170;
  aparece(11.8, 0.8, q => {
    const s = 0.85 + 0.15 * q;
    ctx.translate(DW / 2, logoY); ctx.scale(s, s);
    ctx.drawImage(R.logoBlanco, -logoW / 2, -logoH / 2, logoW, logoH);
  }, 0);

  const tagPx = 200, tagY = logoY + logoH / 2 + 430;
  const t1 = "La mejor forma de ";
  ctx.font = fuente(500, tagPx); const w1 = ctx.measureText(t1).width;
  const xh = ctx.measureText("a").actualBoundingBoxAscent; // altura de las minúsculas de Montserrat
  // Fantasie tiene letras chicas para su tamaño: la escalo para que "cruzar" se vea del mismo tamaño que el resto
  ctx.font = "400px Fantasie"; const cruzPx = 400 * (xh * 1.75) / ctx.measureText("a").actualBoundingBoxAscent;
  ctx.font = `${cruzPx}px Fantasie`; const w2 = ctx.measureText("cruzar").width;
  aparece(12.25, 0.7, () => {
    ctx.fillStyle = blanco; ctx.textAlign = "center"; ctx.font = fuente(500, tagPx);
    ctx.fillText(t1.trim(), DW / 2, tagY);
  }, 0);
  // "cruzar" en la línea de abajo, centrado; se escribe de izquierda a derecha
  const qc = P(12.7, 1.0);
  if (qc > 0) {
    const cx0 = (DW - w2) / 2, cy2 = tagY + 270;
    ctx.save();
    ctx.beginPath(); ctx.rect(cx0 - 60, cy2 - cruzPx, (w2 + 160) * easeOut(qc), cruzPx * 2); ctx.clip();
    ctx.fillStyle = blanco; ctx.textAlign = "left"; ctx.font = `${cruzPx}px Fantasie`;
    ctx.fillText("cruzar", cx0, cy2);
    ctx.restore();
  }
  ctx.restore();
}
