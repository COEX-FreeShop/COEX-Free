// =====================================================================
//  Motor de dibujo de las tarjetas de oferta.
//  Todas las medidas están en píxeles del PSD original
//  ("Plantilla Ofertas_PANTALLAS_Colonia express.psd", mesa 5775 × 3247).
//  El mismo dibujo se usa para la vista previa, el PDF 10×15 y el video.
// =====================================================================

import * as NAV from './temas/navidad.js';
export const DW = 5775;
// Diseño de temporada "Navidad" (ver temas/navidad.js): se activa desde el selector de diseño de marca
let NAVIDAD = false;
// Versión de prueba: la página de demo pone window.COEX_DEMO = true antes de cargar el código
export const DEMO = !!globalThis.COEX_DEMO;            // ancho de la mesa de trabajo
// Impresos: el diseño de 3:2 (15 × 10) se estira hacia abajo para formatos más altos;
// ext = alto agregado en el medio del fondo (franja de papel liso) y el contenido queda centrado
export const FORMATOS = {
  pantalla: { h: 3247, oy: 0, ext: 0 },                                  // 16:9 (pantallas / video)
  '15x10':  { h: 3850, oy: 302, ext: 0, mm: [150, 100], nombre: '15 × 10 cm' },
  '12x10':  { h: 4813, oy: 302 + 963 / 2, ext: 963, mm: [120, 100], nombre: '12 × 10 cm' },
  '10x8':   { h: 4620, oy: 302 + 770 / 2, ext: 770, mm: [100, 80], nombre: '10 × 8 cm' },
};
FORMATOS.impresion = FORMATOS['15x10'];
// Colores de la marca: los originales de Colonia Express, o los de un "diseño de marca" (ver ponerTema)
const AZUL_ORIG = '#325A9D', ROJO_ORIG = '#C53030';
let AZUL = AZUL_ORIG;
let ROJO = ROJO_ORIG;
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
  Object.assign(R, { fondo, textura, bolsa, logo, logoBlanco, fondoOrig: fondo, bolsaOrig: bolsa });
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
// Tipografía: Montserrat (original) o la elegida en el diseño de marca
let FAM = 'Montserrat';
const famCss = () => `"${FAM}", Montserrat, Arial, sans-serif`;
const fuente = (w, px) => `${w} ${px}px ${famCss()}`;
export const FUENTES = {
  'Montserrat': [400, 500, 700, 800, 900], 'Poppins': [400, 500, 700, 800, 900], 'Raleway': [400, 500, 700, 800, 900],
  'Nunito': [400, 500, 700, 800, 900], 'Oswald': [400, 500, 600, 700], 'Playfair Display': [400, 500, 700, 800, 900],
  'Roboto Slab': [400, 500, 700, 800, 900],
};
export async function cargarFuente(fam) {
  if (!FUENTES[fam]) return;
  const id = 'f-' + fam.replace(/\s+/g, '-');
  if (!document.getElementById(id)) {
    const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${fam.replace(/ /g, '+')}:wght@${FUENTES[fam].join(';')}&display=swap`;
    document.head.append(l);
    await new Promise(ok => { l.onload = ok; l.onerror = ok; setTimeout(ok, 6000); });
  }
  try { await Promise.all(FUENTES[fam].map(w => document.fonts.load(`${w} 100px "${fam}"`))); } catch (_) { }
}
// en Navidad, los estilos marcados con "nav" (nombre del producto) van en Fraunces
const fe = (e, px) => NAVIDAD && e.nav ? `900 ${px}px "Fraunces", Georgia, serif` : fuente(e.w, px);
const cacheBase = new Map();
// Línea de base calculada para que el texto de referencia ocupe exactamente la caja que tenía en el PSD
function lineaBase(e) {
  const k = `${FAM}|${NAVIDAD && e.nav}|${e.w}|${e.px}|${e.ref}|${e.b}`;
  if (!cacheBase.has(k)) {
    medidor.font = fe(e, e.px);
    cacheBase.set(k, e.b - medidor.measureText(e.ref).actualBoundingBoxDescent);
  }
  return cacheBase.get(k);
}
function ancho(ctx, s, e, px) {
  ctx.font = fe(e, px);
  if (!e.track) return ctx.measureText(s).width;
  const cs = [...s];
  let t = 0; for (const c of cs) t += ctx.measureText(c).width;
  return t + (e.track / 1000) * px * Math.max(0, cs.length - 1);
}
function escribir(ctx, s, e, px, x, y) { // x = borde izquierdo
  ctx.font = fe(e, px); ctx.fillStyle = e.color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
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
  rr(ctx, b.x, b.y, b.w, b.h, NAVIDAD ? Math.max(b.r, 60) : b.r);   // en Navidad, esquinas más redondeadas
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
// cada estilo de texto recuerda si era azul (color principal) para poder cambiarlo con la marca
for (const e of [...Object.values(E), PIE]) e.rol = e.color === AZUL ? 'prim' : null;
E.titulo.nav = E.mtit.nav = E.mtit2.nav = true;

// ---------- diseño de marca ----------
// tema = null -> diseño original. tema = { nombre, prim, acc, eslogan } + imagen del logo
let TEMA = null, logoTema = null;
const cacheTema = new Map();
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Recolorea una imagen de la gráfica original (fondo, bolsitas) con los colores de la marca,
// conservando la textura del papel: lo azul pasa al color principal y lo rojo al de acento (los tonos claros, a tintes)
function recolorear(img, prim, acc) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  const P = hexRGB(prim), A = hexRGB(acc), PAPEL = 246;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], gg = px[i + 1], b = px[i + 2], L = Math.max(r, gg, b);
    if (L - Math.min(r, gg, b) < 14) continue;          // gris / papel: queda igual
    let a, T, Lref;
    if (r > b) { a = (L - gg) / (L * 0.75); T = A; Lref = 181; }  // familia roja / rosa
    else { a = (b - r) / (b * 0.67); T = P; Lref = 154; }          // familia azul / celeste
    a = Math.max(0, Math.min(1, a));
    const tex = L / (PAPEL + (Lref - PAPEL) * a);          // textura (puntitos del papel)
    for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, (PAPEL + (T[k] - PAPEL) * a) * tex));
  }
  g.putImageData(d, 0, 0); return c;
}
export const ESTILOS_FONDO = { clasico: 'Clásico (franjas)', minimal: 'Minimalista', ondas: 'Ondas' };
// Fondos alternativos dibujados sobre la textura de papel, del mismo tamaño que fondo.jpg.
// Respetan las dos líneas de siempre y dejan liso el centro (los formatos impresos altos lo estiran).
function fondoDibujado(estilo, prim, acc) {
  const W = R.fondoOrig.width, H = R.fondoOrig.height, k = W / 2000; // coordenadas pensadas sobre 2000 x 1333
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(R.textura, 0, 0, W, H); g.scale(k, k);
  const linea = y => { g.fillStyle = prim; g.fillRect(652, y - 4, 1288, 8); };
  const poli = (pts, color, a = 1) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.globalAlpha = 1; };
  if (estilo === 'minimal') {
    linea(250); linea(1066);
    poli([[1720, 110], [2000, 110], [2000, 200], [1680, 200]], acc);
    poli([[1580, 110], [1680, 110], [1640, 200], [1540, 200]], prim, 0.9);
    poli([[0, 1180], [420, 1180], [360, 1333], [0, 1333]], prim);
    poli([[460, 1180], [560, 1180], [500, 1333], [400, 1333]], acc);
    g.globalAlpha = 0.18; g.fillStyle = prim; g.beginPath(); g.arc(250, 260, 190, 0, 7); g.fill();
    g.globalAlpha = 0.22; g.fillStyle = acc; g.beginPath(); g.arc(400, 420, 110, 0, 7); g.fill(); g.globalAlpha = 1;
  } else if (estilo === 'ondas') {
    const onda = (y0, amp, color, a, abajo) => {
      g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.moveTo(0, abajo ? 1333 : 0);
      for (let x = 0; x <= 2000; x += 20) g.lineTo(x, y0 + Math.sin(x / 260 + y0) * amp + (abajo ? x * 0.11 : -x * 0.12)); // abajo baja hacia la derecha: deja libre el logo
      g.lineTo(2000, abajo ? 1333 : 0); g.closePath(); g.fill(); g.globalAlpha = 1;
    };
    onda(330, 40, prim, 0.16, false); onda(230, 35, acc, 0.22, false); onda(130, 30, prim, 0.9, false);
    onda(1110, 35, acc, 0.25, true); onda(1190, 30, prim, 0.9, true); onda(1260, 22, acc, 1, true);
    linea(250); linea(1066);
  }
  return c;
}
export async function ponerTema(tema, logo) {
  NAVIDAD = !!(tema && tema.id === NAV.ID);
  if (NAVIDAD) {
    // diseño de temporada: colores, fondo e ilustraciones propios; logo y textos de Colonia Express
    await Promise.all([NAV.cargarIlustraciones(), NAV.cargarFuentes()]);
    TEMA = null; logoTema = null; FAM = 'Montserrat';
    AZUL = NAV.PAL.NAVY; ROJO = NAV.PAL.COR;
    for (const e of [...Object.values(E), PIE]) if (e.rol === 'prim') e.color = AZUL;
    if (!cacheTema.has(NAV.ID)) cacheTema.set(NAV.ID, { fondo: NAV.fondo(R.fondoOrig.width, R.fondoOrig.height), bolsa: R.bolsaOrig });
    Object.assign(R, cacheTema.get(NAV.ID));
    cacheProd.key = null; return;
  }
  TEMA = tema && tema.prim ? tema : null; logoTema = TEMA ? logo : null;
  AZUL = TEMA ? TEMA.prim : AZUL_ORIG; ROJO = TEMA ? TEMA.acc : ROJO_ORIG;
  for (const e of [...Object.values(E), PIE]) if (e.rol === 'prim') e.color = AZUL;
  FAM = TEMA && FUENTES[TEMA.fuente] ? TEMA.fuente : 'Montserrat';
  if (FAM !== 'Montserrat') await cargarFuente(FAM);
  if (TEMA) {
    const est = ESTILOS_FONDO[TEMA.fondo] ? TEMA.fondo : 'clasico';
    const k = TEMA.prim + TEMA.acc + est;
    if (!cacheTema.has(k)) cacheTema.set(k, {
      fondo: est === 'clasico' ? recolorear(R.fondoOrig, TEMA.prim, TEMA.acc) : fondoDibujado(est, TEMA.prim, TEMA.acc),
      bolsa: recolorear(R.bolsaOrig, TEMA.prim, TEMA.acc),
    });
    Object.assign(R, cacheTema.get(k));
  } else Object.assign(R, { fondo: R.fondoOrig, bolsa: R.bolsaOrig });
  cacheProd.key = null;
}
// logo de abajo a la derecha: el original, o el de la marca ajustado al mismo espacio
function dibujarLogo(ctx, ly) {
  if (!logoTema) { ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(R.logo, 4869, ly, 788, 333); return; }
  const bw = 980, bh = 400, s = Math.min(bw / logoTema.width, bh / logoTema.height);
  const w = logoTema.width * s, h = logoTema.height * s;
  ctx.drawImage(logoTema, 5657 - w, ly + 333 - h + (bh - 333) / 2 - 20, w, h);
}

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
  // en Navidad la foto va limpia (sin la textura de papel)
  if (NAVIDAD) { cacheProd.key = key; cacheProd.cv = cv; return { cv, r }; }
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
  // Navidad: módulos ilustrados en las esquinas en lugar de las bolsitas
  if (NAVIDAD) NAV.modulos(ctx, F.h, t, sello !== 'bolsa' && sello !== 'ninguno');
  else if (sello === 'bolsa') capa(ctx, an(t, 'bolsa'), 576, 320, () => ctx.drawImage(R.bolsa, 365, 108, 422, 423));
  const ly = F.h - 3247 + 2842;
  capa(ctx, an(t, 'logo'), 5263, ly + 166, () => {
    dibujarLogo(ctx, ly);
  });

  ctx.translate(0, F.oy);

  // Producto
  if (producto && d.plantilla !== 'generica' && (d.plantilla !== 'marca' || d.fotoMarca)) {
    const { cv, r } = capaProducto(producto, d.foto || {}, k);
    capa(ctx, an(t, 'producto'), r.x + r.w / 2, r.y + r.h, () => {
      if (NAVIDAD) { ctx.fillStyle = 'rgba(27,36,73,0.14)'; ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h - 6, r.w * 0.55, 46, 0, 0, 7); ctx.fill(); }
      ctx.drawImage(cv, r.x, r.y, r.w, r.h);
    });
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
    if (NAVIDAD) capa(ctx, an(t, 'caja2'), b2.x + b2.w / 2, b2.y + b2.h / 2, () => NAV.icono(ctx, 'Estrella', b2.x + b2.w - 60, b2.y + 40, 300, t));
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
      const b = { x: x0 + i * (w + gap), y: 1887, w, h: 658, r: 20, fill: NAVIDAD && i % 2 ? NAV.PAL.COB : ROJO };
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
      let px = PIE.px; ctx.font = `italic 800 ${px}px ${famCss()}`;
      px *= Math.min(1, PIE.maxW / ctx.measureText(pie).width);
      ctx.font = `italic 800 ${px}px ${famCss()}`;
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
  if (DEMO) marcaDeAgua(ctx, F, k);
}

// Marca de agua de la versión de prueba: texto en diagonal repetido sobre todo el diseño (no se puede recortar)
function marcaDeAgua(ctx, F, k) {
  ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.translate(DW / 2, F.h / 2); ctx.rotate(-0.38);
  ctx.font = fuente(900, 300); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const txt = 'VERSIÓN DE PRUEBA', paso = ctx.measureText(txt).width + 500;
  for (let fy = -6; fy <= 6; fy++) for (let fx = -3; fx <= 3; fx++) {
    const x = fx * paso + (fy % 2 ? paso / 2 : 0), y = fy * 820;
    ctx.lineWidth = 22; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.strokeText(txt, x, y);
    ctx.fillStyle = 'rgba(197,48,48,.30)'; ctx.fillText(txt, x, y);
  }
  ctx.restore();
}

// ---------- cierre del video: fondo azul, leyenda, logo y "La mejor forma de cruzar" ----------
export const CIERRE = 10.6;           // segundo en que empieza la cortina azul
const AZUL_MARCA_ORIG = '#0158A1';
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
  const AZUL_MARCA = TEMA ? TEMA.prim : NAVIDAD ? NAV.PAL.NAVY : AZUL_MARCA_ORIG;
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
    ctx.font = fuente(800, 250); ctx.fillText(TEMA ? (TEMA.nombre || '') : LEYENDA[1], DW / 2, cy - 500);
  });

  if (TEMA) {
    // diseño de marca: logo sobre una placa blanca y, si hay, el eslogan de la marca
    if (logoTema) aparece(11.8, 0.8, q => {
      const bw = 2300, bh = 1000, s0 = Math.min((bw - 240) / logoTema.width, (bh - 200) / logoTema.height), s = 0.85 + 0.15 * q;
      ctx.translate(DW / 2, cy + 260); ctx.scale(s, s);
      ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 90); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.drawImage(logoTema, -logoTema.width * s0 / 2, -logoTema.height * s0 / 2, logoTema.width * s0, logoTema.height * s0);
    }, 0);
    const es = (TEMA.eslogan || '').trim();
    if (es) aparece(12.4, 0.8, () => {
      ctx.fillStyle = blanco; ctx.textAlign = 'center'; let px = 210; ctx.font = fuente(600, px);
      const w = ctx.measureText(es).width; if (w > DW - 600) { px *= (DW - 600) / w; ctx.font = fuente(600, px); }
      ctx.fillText(es, DW / 2, cy + 1080);
    });
    ctx.restore(); return;
  }
  // logo centrado y debajo "La mejor forma de cruzar" en una línea, centrada
  const logoH = 620, logoW = logoH * R.logoBlanco.width / R.logoBlanco.height, logoY = cy + 170;
  aparece(11.8, 0.8, q => {
    const s = 0.85 + 0.15 * q;
    ctx.translate(DW / 2, logoY); ctx.scale(s, s);
    ctx.drawImage(R.logoBlanco, -logoW / 2, -logoH / 2, logoW, logoH);
  }, 0);

  const tagPx = 200, tagY = logoY + logoH / 2 + 430;
  if (NAVIDAD) {
    // Navidad: "Tus regalos viajan con vos" en Fraunces itálica coral, en lugar de "La mejor forma de cruzar"
    aparece(12.25, 0.8, () => {
      ctx.fillStyle = NAV.PAL.ROS; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = 'italic 600 300px "Fraunces", Georgia, serif'; ctx.fillText('Tus regalos viajan con vos', DW / 2, tagY + 60);
    });
    ctx.restore(); return;
  }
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
    let px = l.fam === 'script' ? l.px * 0.82 : l.px; const fam = famCss();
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

// Temas de cada ocasión: colores, textos y un ícono chico dibujado a mano
const TEMAS = {
  navidad: { c1: '#E63946', c2: '#9B1020', acc: '#FFE08A', l1: 'Oferta', l2: 'Navidad', icono: 'acebo' },
  madre:   { c1: '#F0628F', c2: '#B5195A', acc: '#FFE3EC', l1: 'Elegidos para', l2: 'Mamá', icono: 'flor' },
  padre:   { c1: '#2C6BC4', c2: '#0E3478', acc: '#FFD86B', l1: 'Día del', l2: 'Padre', icono: 'corbata' },
  ninez:   { c1: '#8A4DF0', c2: '#4520A6', acc: '#FFE34D', l1: 'Día de la', l2: 'Niñez', icono: 'globos' },
  verano:  { c1: '#FF9A1F', c2: '#E5530A', acc: '#FFF6C2', l1: 'Especiales de', l2: 'Verano', icono: 'sol' },
  texto:   { c1: '#2E6AC0', c2: '#123A80', acc: '#FFD86B', l1: '', l2: '', icono: 'estrellas' },
};
export const ESTILOS_SELLO = { 1: 'Troquelado', 2: 'Cinta', 3: 'Estallido' };

function icono(ctx, tipo, x, y, s, emoji) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (tipo === 'emoji' && emoji) {
    ctx.font = '190px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8; ctx.fillText(emoji, 0, 8);
  }
  else if (tipo === 'acebo') { hoja(ctx, -10, 0, Math.PI + 0.4, 0.9); hoja(ctx, 10, 0, -0.4, 0.9); bolita(ctx, -25, -10, 30, '#E53935'); bolita(ctx, 22, -14, 30, '#E53935'); bolita(ctx, 0, 14, 30, '#E53935'); }
  else if (tipo === 'flor') { flor(ctx, 0, 0, 120, '#FFFFFF', '#FFB3CB'); corazon(ctx, 105, 70, 0.6, '#E8457A', true); }
  else if (tipo === 'corbata') corbata(ctx, 0, -120, 0.75);
  else if (tipo === 'globos') { globo(ctx, -60, -20, 70, '#FF4D6D'); globo(ctx, 55, -40, 62, '#22C55E'); estrella(ctx, 0, 60, 45, '#FFE34D', 0.2); }
  else if (tipo === 'sol') sol(ctx, 0, 0, 85);
  else estrella(ctx, 0, 0, 80, '#E63946', 0.15);
  ctx.restore();
}
// Recorte blanco de sticker: el contorno se dibuja grueso en blanco, con sombra sobre el papel
function recorte(ctx, camino, borde) {
  ctx.save();
  ctx.shadowColor = 'rgba(30,30,40,.35)'; ctx.shadowBlur = 34; ctx.shadowOffsetX = 10; ctx.shadowOffsetY = 18;
  camino(); ctx.lineJoin = 'round'; ctx.lineWidth = borde; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
}
function brillo(ctx, camino, cx, cy, r) {
  ctx.save(); camino(); ctx.clip();
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.3, cy + r * 0.3);
  g.addColorStop(0, 'rgba(255,255,255,.32)'); g.addColorStop(0.45, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - 2 * r, cy - 2 * r, 4 * r, 4 * r); ctx.restore();
}
function textoSello(ctx, l1, l2, T, cx, cy, maxW, px2) {
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const ajusta = (s, px, peso) => { ctx.font = `${peso} ${px}px ${famCss()}`; const w = ctx.measureText(s).width; if (w > maxW) { px *= maxW / w; ctx.font = `${peso} ${px}px ${famCss()}`; } return px; };
  const px1 = l1 ? ajusta(l1, px2 * 0.42, '800') : 0;
  const alto = (l1 ? px1 * 1.05 : 0) + px2 * 0.74;
  let y = cy - alto / 2;
  if (l1) { y += px1 * 0.75; ajusta(l1, px2 * 0.42, '800'); ctx.fillStyle = T.acc; ctx.fillText(l1.toUpperCase(), cx, y); y += px1 * 0.3; }
  const p2 = ajusta(l2, px2, 'italic 900');
  y += p2 * 0.74;
  ctx.lineWidth = p2 * 0.14; ctx.strokeStyle = T.c2; ctx.strokeText(l2, cx, y);
  ctx.fillStyle = '#fff'; ctx.fillText(l2, cx, y);
  ctx.restore();
}

export function dibujarSello(ctx, tipo, d, cx, cy, r) {
  ctx.save();
  if (tipo === 'imagen') {
    if (selloPropio) { const iw = selloPropio.width, ih = selloPropio.height, s = Math.min(2 * r / iw, 2 * r / ih); ctx.drawImage(selloPropio, cx - iw * s / 2, cy - ih * s / 2, iw * s, ih * s); }
    ctx.restore(); return;
  }
  // tipo: una ocasión fija, un sello guardado ('p:<id>') o directamente un tema (vista previa)
  const T = typeof tipo === 'object' ? { ...tipo }
    : String(tipo).startsWith('p:') ? { ...((d.sellosPropios || []).find(x => 'p:' + x.id === tipo) || {}) }
    : { ...TEMAS[tipo] };
  if (!T.c1) { ctx.restore(); return; }
  if (tipo === 'texto') { T.l1 = (d.selloL1 || '').trim(); T.l2 = (d.selloL2 || '').trim() || 'Oferta'; }
  const estilo = +d.selloEstilo || 1;

  if (estilo === 1) {
    // Troquelado: silueta ondulada, borde blanco, apenas girado y con una esquina levantada
    ctx.translate(cx, cy); ctx.rotate(-0.1); ctx.translate(-cx, -cy);
    const R = r * 0.86, n = 11;
    const camino = () => { ctx.beginPath(); for (let i = 0; i <= 220; i++) { const a = i / 220 * Math.PI * 2, rr = R * (1 + 0.055 * Math.cos(a * n)); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); };
    recorte(ctx, camino, 70);
    camino(); ctx.fillStyle = grad(ctx, cx, cy, R, T.c1, T.c2); ctx.fill();
    ctx.save(); ctx.setLineDash([26, 22]); ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.8, 0, 7); ctx.stroke(); ctx.restore();
    brillo(ctx, camino, cx, cy, R);
    textoSello(ctx, T.l1, T.l2, T, cx, cy + 20, R * 1.45, 260);
    icono(ctx, T.icono, cx + R * 0.7, cy - R * 0.78, 0.95, T.emoji);
    // esquina despegada
    const px = cx + R * 0.62, py = cy + R * 0.66;
    ctx.save(); ctx.beginPath(); ctx.moveTo(px - 120, py + 70); ctx.quadraticCurveTo(px - 10, py - 10, px + 70, py - 120); ctx.lineTo(px + 95, py + 95); ctx.closePath();
    ctx.fillStyle = '#F3F1EC'; ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(px - 120, py + 70); ctx.quadraticCurveTo(px - 10, py - 10, px + 70, py - 120); ctx.quadraticCurveTo(px - 70, py - 60, px - 120, py + 70);
    const gp = ctx.createLinearGradient(px - 80, py - 80, px + 30, py + 30); gp.addColorStop(0, '#FFFFFF'); gp.addColorStop(1, '#CFCAC0');
    ctx.fillStyle = gp; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 20; ctx.shadowOffsetX = -6; ctx.shadowOffsetY = -6; ctx.fill(); ctx.restore();
  } else if (estilo === 2) {
    // Cinta: etiqueta alargada en diagonal con puntas en V y una pestaña con el ícono
    ctx.translate(cx + 40, cy - 30); ctx.rotate(-0.17);
    const W = r * 2.3, H = r * 0.82, v = H * 0.32;
    const camino = () => { ctx.beginPath(); ctx.moveTo(-W / 2, -H / 2); ctx.lineTo(W / 2, -H / 2); ctx.lineTo(W / 2 - v, 0); ctx.lineTo(W / 2, H / 2); ctx.lineTo(-W / 2, H / 2); ctx.lineTo(-W / 2 + v, 0); ctx.closePath(); };
    const tab = () => { ctx.beginPath(); ctx.arc(-W * 0.3, -H / 2 - 10, H * 0.42, Math.PI, 0); ctx.closePath(); };
    recorte(ctx, () => { tab(); }, 60); recorte(ctx, camino, 60);
    tab(); ctx.fillStyle = T.acc; ctx.fill();
    camino(); ctx.fillStyle = grad(ctx, 0, 0, H, T.c1, T.c2); ctx.fill();
    ctx.save(); camino(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.12)';
    for (let x = -W; x < W; x += 110) { ctx.beginPath(); ctx.moveTo(x, -H); ctx.lineTo(x + 50, -H); ctx.lineTo(x + 50 + H, H); ctx.lineTo(x + H, H); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.setLineDash([22, 18]); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.6)';
    ctx.beginPath(); ctx.moveTo(-W / 2 + v + 30, -H / 2 + 34); ctx.lineTo(W / 2 - v - 30, -H / 2 + 34); ctx.moveTo(-W / 2 + v + 30, H / 2 - 34); ctx.lineTo(W / 2 - v - 30, H / 2 - 34); ctx.stroke(); ctx.restore();
    textoSello(ctx, T.l1, T.l2, T, 30, 8, W - 2 * v - 140, 240);
    icono(ctx, T.icono, -W * 0.3, -H / 2 - 60, 0.75, T.emoji);
  } else {
    // Estallido: estrella de muchas puntas con aro de color y borde blanco
    ctx.translate(cx, cy); ctx.rotate(0.12); ctx.translate(-cx, -cy);
    const R = r * 0.95, n = 20;
    const camino = () => { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? R * 0.83 : R; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); };
    recorte(ctx, camino, 56);
    camino(); ctx.fillStyle = T.acc; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.72, 0, 7); ctx.fillStyle = grad(ctx, cx, cy, R, T.c1, T.c2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R * 0.64, 0, 7); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke(); ctx.restore();
    brillo(ctx, camino, cx, cy, R);
    icono(ctx, T.icono, cx, cy - R * 0.47, 0.5, T.emoji);
    textoSello(ctx, T.l1, T.l2, T, cx, cy + R * 0.16, R * 0.98, 230);
  }
  ctx.restore();
}
