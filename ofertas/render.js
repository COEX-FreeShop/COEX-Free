// =====================================================================
//  Motor de dibujo de las tarjetas de oferta.
//  Todas las medidas están en píxeles del PSD original
//  ("Plantilla Ofertas_PANTALLAS_Colonia express.psd", mesa 5775 × 3247).
//  El mismo dibujo se usa para la vista previa, el PDF 10×15 y el video.
// =====================================================================

export const DW = 5775;            // ancho de la mesa de trabajo
// Impresos: el diseño de 3:2 (15 × 10) se estira hacia abajo para formatos más altos;
// ext = alto agregado en el medio del fondo (franja de papel liso) y el contenido queda centrado
export const FORMATOS = {
  pantalla: { h: 3247, oy: 0, ext: 0 },                                  // 16:9 (pantallas / video)
  '15x10':  { h: 3850, oy: 302, ext: 0, mm: [150, 100], nombre: '15 × 10 cm' },
  '12x10':  { h: 4813, oy: 302 + 963 / 2, ext: 963, mm: [120, 100], nombre: '12 × 10 cm' },
  '10x8':   { h: 4620, oy: 302 + 770 / 2, ext: 770, mm: [100, 80], nombre: '10 × 8 cm' },
};
FORMATOS.impresion = FORMATOS['15x10'];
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
  await document.fonts.load('italic 900 100px Montserrat');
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
  a_rot:   { w: 400, px: 150, color: AZUL, track: -25, ref: 'ANTES', b: 2478 },
  a_pre:   { w: 700, px: 215, color: AZUL, ref: 'U$S 34', b: 2522 },
  o_rot:   { w: 900, px: 270, color: BLANCO, track: -25, ref: 'OFERTA', b: 1910 },
  o_pre:   { w: 800, px: 420, color: BLANCO, ref: 'U$S 28', b: 1985 },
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
  gen:     { w: 900, px: 900, color: BLANCO },
  mtit:    { w: 700, px: 420, color: AZUL, ref: 'LAURA MERCIER', b: 1290 },
  mtit2:   { w: 700, px: 400, color: AZUL, ref: 'LAURA MERCIER', b: 1180 },
  msub:    { w: 400, px: 260, color: AZUL, ref: 'PERFUMES', b: 1560 },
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
    case 'sello':    { const p = easeBack(P(0.3, 0.8)); o = { a: clamp(P(0.3, 0.3)), s: (0.3 + 0.7 * p) * pulso(6.5) }; break; }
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
  if (!F.ext) {
    ctx.translate(0, F === FORMATOS.pantalla ? 0 : 302);
    if (t != null) { const z = 1.05 - 0.05 * easeOut(clamp(t / DURACION)); ctx.translate(DW / 2, 1624); ctx.scale(z, z); ctx.translate(-DW / 2, -1624); }
    ctx.drawImage(R.fondo, 0, FONDO_Y, DW, FONDO_H);
  } else {
    // parte de arriba, franja de papel liso repetida y parte de abajo (corrida hacia abajo)
    const sw = R.fondo.width, sh = R.fondo.height, e = FONDO_H / sh, corte = Math.round(sh * 0.552);
    const b0 = Math.round(sh * 0.494), bh = Math.round(sh * 0.117);
    ctx.drawImage(R.fondo, 0, 0, sw, corte, 0, 0, DW, corte * e);
    for (let y = corte * e; y < corte * e + F.ext; y += bh * e - 2) ctx.drawImage(R.fondo, 0, b0, sw, bh, 0, y, DW, bh * e);
    ctx.drawImage(R.fondo, 0, corte, sw, sh - corte, 0, corte * e + F.ext, DW, (sh - corte) * e);
  }
  ctx.restore();

  // Íconos fijos a las esquinas
  const sello = d.sello || 'bolsa';
  if (sello === 'bolsa') capa(ctx, an(t, 'bolsa'), 576, 320, () => ctx.drawImage(R.bolsa, 365, 108, 422, 423));
  const ly = F.h - 3247 + 2842;
  capa(ctx, an(t, 'logo'), 5263, ly + 166, () => {
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(R.logo, 4869, ly, 788, 333);
  });

  ctx.translate(0, F.oy);

  // Producto
  if (producto && d.plantilla !== 'generica' && (d.plantilla !== 'marca' || d.fotoMarca)) {
    const { cv, r } = capaProducto(producto, d.foto || {}, k);
    capa(ctx, an(t, 'producto'), r.x + r.w / 2, r.y + r.h, () => ctx.drawImage(cv, r.x, r.y, r.w, r.h));
  }

  const P = d.plantilla;
  // Textos
  if (P !== 'generica' && P !== 'marca') {
    capa(ctx, an(t, 'titulo'), 3723, 820, () => titulo(ctx, up(d.titulo), E.titulo, 3723, 3450));
    capa(ctx, an(t, 'sub'), 3731, 1215, () => fila(ctx, [{ s: up(d.sub), e: E.sub }], 3731, 3450));
  }

  if (P === 'generica') {
    // Sólo la mecánica, bien grande (3x2, 50% OFF…)
    const b = { x: 1450, y: 1150, w: 3800, h: 1400, r: 130, fill: ROJO };
    capa(ctx, an(t, 'caja2'), b.x + b.w / 2, b.y + b.h / 2, () => {
      caja(ctx, b);
      textoEnCaja(ctx, (d.mecanica || '').trim() || 'OFERTA', E.gen, b.x + b.w / 2, b.y + b.h / 2, b.w - 300, b.h - 260);
    });
  } else if (P === 'marca') {
    // Marca + mecánica; la foto al costado es opcional
    const conFoto = !!(d.fotoMarca && producto);
    const cx = conFoto ? 3925 : 3350, maxW = conFoto ? 2650 : 3800;
    const sub = up(d.sub);
    capa(ctx, an(t, 'titulo'), cx, 1100, () => titulo(ctx, up(d.titulo), sub ? E.mtit2 : E.mtit, cx, maxW));
    if (sub) capa(ctx, an(t, 'sub'), cx, 1500, () => fila(ctx, [{ s: sub, e: E.msub }], cx, maxW));
    const b = { x: cx - maxW / 2, y: sub ? 1780 : 1520, w: maxW, h: sub ? 950 : 1150, r: 110, fill: ROJO };
    capa(ctx, an(t, 'caja2'), b.x + b.w / 2, b.y + b.h / 2, () => {
      caja(ctx, b);
      textoEnCaja(ctx, (d.mecanica || '').trim() || 'OFERTA', E.gen, b.x + b.w / 2, b.y + b.h / 2, b.w - 260, b.h - 230);
    });
  } else if (P === 'antes') {
    // La oferta arriba y grande; el precio anterior abajo, más chico
    const b2 = { x: 2480, y: 1490, w: 2540, h: 640, r: 24, fill: ROJO };
    const b1 = { x: 2930, y: 2245, w: 1640, h: 360, r: 20, stroke: AZUL, lw: 7 };
    const mec = (d.mecanica || '').trim();
    // con mecánica, un recuadro blanco pisa el borde izquierdo del rojo y el texto del rojo se corre a la derecha
    let b3 = null, ox = 3750, ow = b2.w - 160;
    if (mec) {
      const w3 = Math.max(600, Math.min(1150, ancho(ctx, mec, E.mec, 330) + 150));
      b3 = { x: 1990, y: 1440, w: w3, h: 740, r: 22, fill: BLANCO, stroke: AZUL, lw: 7 };
      const izq = b3.x + b3.w + 40, der = b2.x + b2.w - 70;
      ox = (izq + der) / 2; ow = der - izq;
    }
    capa(ctx, an(t, 'caja1'), b1.x + b1.w / 2, b1.y + b1.h / 2, () => {
      caja(ctx, b1);
      fila(ctx, [{ s: up(d.rotAntes), e: E.a_rot }, { s: precio(d.moneda, d.antes), e: E.a_pre, tachar: d.tachar }], b1.x + b1.w / 2, b1.w - 160, 90);
    });
    capa(ctx, an(t, 'caja2'), b2.x + b2.w / 2, b2.y + b2.h / 2, () => {
      caja(ctx, b2);
      fila(ctx, [{ s: up(d.rotOferta), e: E.o_rot }, { s: precio(d.moneda, d.oferta), e: E.o_pre }], ox, ow, 120);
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

  // Sello de ocasión especial (arriba a la izquierda, por encima de la foto)
  if (sello !== 'bolsa' && sello !== 'ninguno') {
    ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0);
    capa(ctx, an(t, 'sello'), 610, 600, () => dibujarSello(ctx, sello, d, 610, 600, 460));
    ctx.restore();
  }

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

// =====================================================================
//  Sellos de ocasiones especiales, dibujados a mano (vectores), no imágenes.
// =====================================================================
let selloPropio = null;
export function ponerSelloPropio(img) { selloPropio = img; }
export const SELLOS = {
  bolsa: 'Bolsitas (habitual)', ninguno: 'Sin ícono', navidad: 'Navidad', madre: 'Día de la Madre',
  padre: 'Día del Padre', ninez: 'Día de la Niñez', verano: 'Especiales de Verano', texto: 'Texto propio', imagen: 'Logo / imagen propia',
};
const ORO = ['#F6D77B', '#C9952E'];
function grad(ctx, cx, cy, r, c1, c2) {
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r); g.addColorStop(0, c1); g.addColorStop(1, c2); return g;
}
function disco(ctx, cx, cy, r, c1, c2, anillo = ORO) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = grad(ctx, cx, cy, r, anillo[0], anillo[1]); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, 7); ctx.fillStyle = grad(ctx, cx, cy, r, c1, c2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.84, 0, 7); ctx.lineWidth = r * 0.018; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
  // brillo
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, 7); ctx.clip();
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.5, 0, cx - r * 0.35, cy - r * 0.5, r * 0.9);
  g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); ctx.restore();
}
function rotulo(ctx, lineas, cx, cy, r, o = {}) {
  // lineas: [{s, px, fam:'script'|'sans', color}]
  const alto = lineas.reduce((a, l) => a + l.px * (l.fam === 'script' ? 0.95 : 0.9), 0);
  let y = cy - alto / 2 + (o.dy || 0);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for (const l of lineas) {
    // "script" = cursiva bien gruesa (se lee de lejos y tiene todos los acentos)
    let px = l.fam === 'script' ? l.px * 0.82 : l.px; const fam = 'Montserrat, Arial, sans-serif';
    const peso = l.fam === 'script' ? 'italic 900 ' : (l.peso || 900) + ' ';
    ctx.font = `${peso}${px}px ${fam}`;
    const w = ctx.measureText(l.s).width, max = r * 1.55;
    if (w > max) { px *= max / w; ctx.font = `${peso}${px}px ${fam}`; }
    y += px * (l.fam === 'script' ? 0.95 : 0.9);
    ctx.lineJoin = 'round';
    if (l.borde) { ctx.lineWidth = px * 0.16; ctx.strokeStyle = l.borde; ctx.strokeText(l.s, cx, y - px * 0.12); }
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8;
    ctx.fillStyle = l.color || '#fff'; ctx.fillText(l.s, cx, y - px * 0.12);
    ctx.shadowColor = 'transparent';
  }
  ctx.restore();
}
function mono(ctx, cx, cy, s, color, borde) {
  // moño de dos lazos y dos cintas
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = color; ctx.strokeStyle = borde; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  const lazo = sx => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(sx * 60, -150, sx * 230, -120, sx * 200, -10); ctx.bezierCurveTo(sx * 190, 50, sx * 80, 40, 0, 0); ctx.fill(); ctx.stroke(); };
  const cinta = sx => { ctx.beginPath(); ctx.moveTo(sx * 10, 10); ctx.lineTo(sx * 130, 170); ctx.lineTo(sx * 85, 165); ctx.lineTo(sx * 70, 200); ctx.lineTo(sx * -15, 25); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  cinta(-1); cinta(1); lazo(-1); lazo(1);
  ctx.beginPath(); ctx.ellipse(0, 0, 45, 38, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function hoja(ctx, x, y, ang, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(40, -40, 90, -30, 130, -55); ctx.bezierCurveTo(125, -20, 150, 0, 170, 0);
  ctx.bezierCurveTo(150, 0, 125, 20, 130, 55); ctx.bezierCurveTo(90, 30, 40, 40, 0, 0);
  ctx.fillStyle = '#1F7A3A'; ctx.fill(); ctx.strokeStyle = '#0F4D22'; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(160, 0); ctx.strokeStyle = '#7CC08A'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
}
function bolita(ctx, x, y, r, c) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#fff'); g.addColorStop(0.25, c); g.addColorStop(1, c);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = g; ctx.fill();
}
function estrella(ctx, x, y, r, c, rot = 0, puntas = 5) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < puntas * 2; i++) { const a = i * Math.PI / puntas - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = r * 0.12; ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.stroke(); ctx.restore();
}
function corazon(ctx, x, y, s, c, relleno = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath();
  ctx.moveTo(0, 30); ctx.bezierCurveTo(-90, -30, -45, -95, 0, -50); ctx.bezierCurveTo(45, -95, 90, -30, 0, 30);
  if (relleno) { ctx.fillStyle = c; ctx.fill(); } else { ctx.lineWidth = 9; ctx.strokeStyle = c; ctx.stroke(); }
  ctx.restore();
}
function flor(ctx, x, y, r, c1, c2) {
  ctx.save(); ctx.translate(x, y);
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.rotate(i * Math.PI * 2 / 5);
    ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.36, r * 0.58, 0, 0, 7);
    ctx.fillStyle = grad(ctx, 0, -r * 0.55, r * 0.6, c1, c2); ctx.fill(); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, 7); ctx.fillStyle = '#FFD54F'; ctx.fill();
  ctx.restore();
}
function sol(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#FFB300';
  for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * Math.PI / 6); ctx.beginPath(); ctx.moveTo(-r * 0.16, -r * 1.05); ctx.lineTo(0, -r * 1.5); ctx.lineTo(r * 0.16, -r * 1.05); ctx.fill(); ctx.restore(); }
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, '#FFF59D'); g.addColorStop(1, '#FFC107');
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = r * 0.06; ctx.strokeStyle = '#F57F17'; ctx.stroke();
  ctx.restore();
}
function globo(ctx, x, y, r, c) {
  ctx.beginPath(); ctx.moveTo(x, y + r * 1.15); ctx.bezierCurveTo(x - r * 0.3, y + r * 1.6, x + r * 0.3, y + r * 1.9, x, y + r * 2.4);
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r * 1.05, 0, 0, 7);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r * 1.1); g.addColorStop(0, '#fff'); g.addColorStop(0.3, c); g.addColorStop(1, c);
  ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - r * 0.15, y + r * 1.15); ctx.lineTo(x + r * 0.15, y + r * 1.15); ctx.lineTo(x, y + r * 1.0); ctx.fillStyle = c; ctx.fill();
}
function corbata(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#C62828'; ctx.strokeStyle = '#7F0000'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(25, 50); ctx.lineTo(-25, 50); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-25, 50); ctx.lineTo(25, 50); ctx.lineTo(55, 260); ctx.lineTo(0, 320); ctx.lineTo(-55, 260); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 12;
  for (const yy of [110, 180, 250]) { ctx.beginPath(); ctx.moveTo(-45, yy); ctx.lineTo(45, yy - 50); ctx.stroke(); }
  ctx.restore();
}

export function dibujarSello(ctx, tipo, d, cx, cy, r) {
  ctx.save();
  if (tipo === 'navidad') {
    disco(ctx, cx, cy, r, '#D32F2F', '#8E0A1F');
    hoja(ctx, cx - 60, cy - r * 0.88, Math.PI + 0.35, 1.25); hoja(ctx, cx + 60, cy - r * 0.88, -0.35, 1.25);
    hoja(ctx, cx - 30, cy - r * 0.92, -Math.PI / 2 - 0.9, 0.95); hoja(ctx, cx + 30, cy - r * 0.92, -Math.PI / 2 + 0.9, 0.95);
    bolita(ctx, cx - 55, cy - r * 0.86, 34, '#E53935'); bolita(ctx, cx + 55, cy - r * 0.86, 34, '#E53935'); bolita(ctx, cx, cy - r * 0.98, 34, '#E53935');
    rotulo(ctx, [{ s: 'Oferta', px: 250, fam: 'script' }, { s: 'Navidad', px: 250, fam: 'script' }], cx, cy, r, { dy: -40 });
    // regalito
    const gx = cx, gy = cy + r * 0.55;
    ctx.fillStyle = '#fff'; ctx.fillRect(gx - 85, gy - 40, 170, 120); ctx.fillStyle = '#F6D77B'; ctx.fillRect(gx - 95, gy - 70, 190, 40);
    ctx.fillStyle = '#D32F2F'; ctx.fillRect(gx - 16, gy - 70, 32, 150);
    mono(ctx, gx, gy - 72, 0.35, '#D32F2F', '#7F0000');
    for (const [x, y, rr] of [[-0.55, 0.3, 26], [0.6, 0.25, 22], [-0.45, -0.45, 18], [0.5, -0.5, 20]]) estrella(ctx, cx + x * r, cy + y * r, rr, '#fff', 0, 6);
  } else if (tipo === 'madre') {
    disco(ctx, cx, cy, r, '#D81B60', '#880E4F');
    mono(ctx, cx, cy - r * 0.92, 0.85, '#F06292', '#AD1457');
    rotulo(ctx, [{ s: 'Elegidos', px: 190, fam: 'script' }, { s: 'para', px: 120, fam: 'script' }, { s: 'Mamá', px: 240, fam: 'script' }], cx, cy, r, { dy: -10 });
    corazon(ctx, cx, cy + r * 0.62, 1.0, '#fff');
    flor(ctx, cx - r * 0.82, cy + r * 0.55, 140, '#FCE4EC', '#F48FB1'); flor(ctx, cx - r * 0.52, cy + r * 0.85, 105, '#FCE4EC', '#EC407A');
    hoja(ctx, cx - r * 0.98, cy + r * 0.85, Math.PI - 0.6, 0.8);
  } else if (tipo === 'padre') {
    disco(ctx, cx, cy, r, '#1E5AA8', '#0B2E66');
    rotulo(ctx, [{ s: 'Día del', px: 150, fam: 'sans', peso: 800 }, { s: 'Padre', px: 270, fam: 'script' }], cx, cy, r, { dy: -70 });
    corbata(ctx, cx + r * 0.72, cy + r * 0.25, 0.9);
    for (const [x, y, rr] of [[-0.6, -0.55, 30], [0.55, -0.6, 24], [-0.55, 0.55, 22]]) estrella(ctx, cx + x * r, cy + y * r, rr, '#F6D77B');
    corazon(ctx, cx - 10, cy + r * 0.6, 0.9, '#F6D77B', true);
  } else if (tipo === 'ninez') {
    disco(ctx, cx, cy, r, '#2196F3', '#1A237E', ['#FFEB3B', '#FF9800']);
    globo(ctx, cx - r * 0.78, cy - r * 0.78, 95, '#E53935'); globo(ctx, cx + r * 0.8, cy - r * 0.72, 80, '#43A047');
    estrella(ctx, cx + r * 0.05, cy - r * 0.95, 85, '#FFEB3B', 0.2);
    rotulo(ctx, [{ s: 'Día de la', px: 135, fam: 'sans', peso: 800 }, { s: 'Niñez', px: 230, fam: 'sans', color: '#FFEB3B', borde: '#E65100' }], cx, cy, r, { dy: -10 });
    for (const [x, y, rr, c] of [[-0.62, 0.48, 40, '#FF4081'], [0.6, 0.5, 36, '#00E5FF'], [0, 0.7, 30, '#FFEB3B']]) estrella(ctx, cx + x * r, cy + y * r, rr, c, 0.4);
  } else if (tipo === 'verano') {
    disco(ctx, cx, cy, r, '#4FC3F7', '#0277BD');
    // arena y olas
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, 7); ctx.clip();
    ctx.fillStyle = '#29B6F6'; ctx.beginPath(); ctx.moveTo(cx - r, cy + r * 0.45);
    for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo(cx - r + (i + 0.5) * r / 4, cy + r * (i % 2 ? 0.38 : 0.52), cx - r + (i + 1) * r / 4, cy + r * 0.45);
    ctx.lineTo(cx + r, cy + r); ctx.lineTo(cx - r, cy + r); ctx.fill();
    ctx.fillStyle = '#FFE082'; ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.05, r * 1.1, r * 0.42, 0, 0, 7); ctx.fill();
    ctx.restore();
    sol(ctx, cx, cy - r * 0.9, 120);
    rotulo(ctx, [{ s: 'Especiales de', px: 120, fam: 'sans', peso: 800 }, { s: 'Verano', px: 230, fam: 'sans', color: '#FFEB3B', borde: '#E65100' }], cx, cy, r, { dy: -30 });
    // sombrilla
    const ux = cx - r * 0.55, uy = cy + r * 0.55;
    ctx.save(); ctx.translate(ux, uy); ctx.rotate(-0.35);
    ctx.strokeStyle = '#5D4037'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, 140); ctx.stroke();
    const cs = ['#E53935', '#fff', '#E53935', '#fff'];
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, -150); ctx.arc(0, -40, 170, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); ctx.closePath(); ctx.fillStyle = cs[i]; ctx.fill(); }
    ctx.restore();
    // pelota
    const px = cx + r * 0.55, py = cy + r * 0.62, pr = 85;
    ctx.save(); ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.clip();
    ['#fff', '#E53935', '#FFEB3B', '#1E88E5', '#fff', '#43A047'].forEach((c, i) => { ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, pr, i * Math.PI / 3, (i + 1) * Math.PI / 3); ctx.fillStyle = c; ctx.fill(); });
    ctx.restore(); ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.stroke();
  } else if (tipo === 'texto') {
    disco(ctx, cx, cy, r, '#2E5FA8', '#14336B', ['#E53935', '#9E1B1B']);
    const l1 = (d.selloL1 || '').trim(), l2 = (d.selloL2 || '').trim();
    const ls = []; if (l1) ls.push({ s: l1, px: 150, fam: 'sans', peso: 800 }); if (l2) ls.push({ s: l2, px: 250, fam: 'script' });
    if (!ls.length) ls.push({ s: 'Oferta', px: 250, fam: 'script' });
    rotulo(ctx, ls, cx, cy, r);
    estrella(ctx, cx, cy - r * 0.62, 50, '#F6D77B'); estrella(ctx, cx - 120, cy - r * 0.55, 30, '#F6D77B'); estrella(ctx, cx + 120, cy - r * 0.55, 30, '#F6D77B');
  } else if (tipo === 'imagen' && selloPropio) {
    const iw = selloPropio.width, ih = selloPropio.height, s = Math.min(2 * r / iw, 2 * r / ih);
    ctx.drawImage(selloPropio, cx - iw * s / 2, cy - ih * s / 2, iw * s, ih * s);
  }
  ctx.restore();
}
