// =====================================================================
//  Diseño de temporada "Navidad a bordo" (Colonia Express · Free Shop).
//  Es un diseño incorporado del selector "Diseño de marca": no toca el diseño original.
//  Todo lo navideño vive en este archivo; para quitarlo alcanza con borrar la opción
//  (o dejar que venza: después de HASTA la opción deja de aparecer).
// =====================================================================
export const ID = 'navidad';
export const NOMBRE = 'Navidad (Colonia Express)';
export const HASTA = '2027-01-10';               // último día en que se ofrece la opción
export const vigente = (hoy = new Date()) => hoy.toISOString().slice(0, 10) <= HASTA;
export const PAL = { NAVY: '#1B2449', N2: '#2A3770', COB: '#1E4FD8', COR: '#EE4458', ROS: '#F4798A', NIE: '#D9DCE3', NV: '#F7F4EF', CEL: '#6E93F0' };

// ---------- ilustraciones (las mismas de las pantallas, cenefas y columna 360; sin amarillos) ----------
const SVG = (() => {
  const C = '#1E4FD8', N = '#1B2449', N2 = '#2A3770', R = '#EE4458', P = '#F4798A', G = '#D9DCE3', W = '#F7F4EF', B = '#B8323F', L = '#6E93F0', K = '#5A2E2A', K2 = '#74403A';
  // donde había amarillo: blanco por defecto; faro rosa, nariz coral, tapa y papel en niebla
  const Yof = { 'Esfera faro': P, 'Muñeco': R, 'Perfume': G, 'Chocolate': G };
  const src = {
    'Esfera faro': Y => `<circle cx="100" cy="86" r="62" fill="#EEF1F6"/><rect x="90" y="58" width="20" height="64" fill="${W}"/><rect x="90" y="78" width="20" height="10" fill="${R}"/><rect x="85" y="50" width="30" height="10" fill="${N}"/><rect x="91" y="38" width="18" height="12" fill="${Y}"/><path d="M87 38 L100 26 L113 38Z" fill="${R}"/><path d="M42 112 Q100 98 158 112 Q156 132 146 140 Q100 152 54 140 Q44 132 42 112Z" fill="#FFFFFF"/><circle cx="64" cy="70" r="3" fill="${G}"/><circle cx="136" cy="58" r="3" fill="${G}"/><circle cx="126" cy="96" r="2.5" fill="${G}"/><circle cx="72" cy="46" r="2.5" fill="${G}"/><path d="M58 146 H142 L156 178 H44Z" fill="${N}"/><rect x="54" y="142" width="92" height="9" rx="3" fill="${N2}"/>`,
    'Bola': Y => `<rect x="98.5" y="0" width="3" height="58" fill="${B}"/><rect x="90" y="54" width="20" height="14" rx="3" fill="${Y}"/><circle cx="100" cy="116" r="50" fill="${R}"/><path d="M53 104 L64 94 L76 104 L88 94 L100 104 L112 94 L124 104 L136 94 L147 104" stroke="${P}" stroke-width="5" stroke-linejoin="round"/><path d="M53 132 L64 142 L76 132 L88 142 L100 132 L112 142 L124 132 L136 142 L147 132" stroke="${P}" stroke-width="5" stroke-linejoin="round"/><circle cx="76" cy="118" r="4" fill="${W}"/><circle cx="100" cy="118" r="4" fill="${W}"/><circle cx="124" cy="118" r="4" fill="${W}"/>`,
    'Árbol': Y => `<rect x="92" y="156" width="16" height="16" fill="${N}"/><rect x="78" y="168" width="44" height="22" rx="5" fill="${R}"/><path d="M100 30 L152 160 H48Z" fill="${N}"/><path d="M80 84 Q100 80 118 70" stroke="${R}" stroke-width="3" stroke-linecap="round"/><path d="M68 116 Q100 108 130 96" stroke="${W}" stroke-width="2.5" stroke-linecap="round"/><path d="M58 146 Q100 136 142 122" stroke="${R}" stroke-width="3" stroke-linecap="round"/><circle cx="92" cy="66" r="4" fill="${R}"/><circle cx="112" cy="98" r="4" fill="${R}"/><circle cx="82" cy="128" r="4" fill="${W}"/><circle cx="124" cy="140" r="4" fill="${R}"/><circle cx="98" cy="146" r="3" fill="${Y}"/><path d="M100 8 L106 22 L121 22 L109 31 L113 46 L100 37 L87 46 L91 31 L79 22 L94 22Z" fill="${W}"/>`,
    'Media': Y => `<rect x="98.5" y="0" width="3" height="44" fill="${C}"/><path d="M82 60 H126 V136 Q126 150 114 158 L84 176 Q66 186 56 170 Q48 156 64 146 L82 134Z" fill="${P}"/><circle cx="96" cy="88" r="6" fill="${R}"/><circle cx="114" cy="110" r="6" fill="${R}"/><circle cx="94" cy="128" r="6" fill="${R}"/><circle cx="112" cy="146" r="6" fill="${R}"/><circle cx="76" cy="164" r="6" fill="${R}"/><rect x="74" y="40" width="60" height="28" rx="12" fill="${W}"/>`,
    'Bastón': Y => `<path d="M84 182 V72 Q84 40 110 40 Q136 40 136 66 V78" stroke="${W}" stroke-width="18" stroke-linecap="round"/><path d="M84 182 V72 Q84 40 110 40 Q136 40 136 66 V78" stroke="${R}" stroke-width="18" stroke-dasharray="10 14"/>`,
    'Copo': Y => `<path d="M100 36 V164 M45 68 L155 132 M45 132 L155 68" stroke="${W}" stroke-width="6" stroke-linecap="round"/><path d="M86 48 L100 60 L114 48 M86 152 L100 140 L114 152 M50 90 L66 82 L62 64 M150 110 L134 118 L138 136 M50 110 L66 118 L62 136 M150 90 L134 82 L138 64" stroke="${W}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="100" r="9" fill="${W}"/>`,
    'Regalo': Y => `<rect x="44" y="84" width="112" height="94" fill="${N}"/><rect x="36" y="66" width="128" height="28" fill="${N2}"/><rect x="92" y="66" width="16" height="112" fill="${R}"/><path d="M100 66 Q70 28 58 50 Q52 66 100 66Z" fill="${Y}"/><path d="M100 66 Q130 28 142 50 Q148 66 100 66Z" fill="${Y}"/><circle cx="100" cy="64" r="7" fill="${B}"/>`,
    'Muñeco': Y => `<path d="M50 190 Q46 150 100 140 Q154 150 150 190Z" fill="#FFFFFF"/><circle cx="100" cy="116" r="34" fill="#FFFFFF"/><circle cx="100" cy="72" r="24" fill="#FFFFFF"/><rect x="80" y="40" width="40" height="8" rx="2" fill="${N}"/><rect x="86" y="14" width="28" height="30" rx="3" fill="${N}"/><rect x="86" y="34" width="28" height="6" fill="${R}"/><path d="M100 74 L124 80 L100 82Z" fill="${Y}"/><circle cx="92" cy="66" r="3" fill="${N}"/><circle cx="108" cy="66" r="3" fill="${N}"/><path d="M74 92 Q100 102 126 92 V102 Q100 112 74 102Z" fill="${R}"/><rect x="112" y="98" width="12" height="30" rx="4" fill="${R}"/><circle cx="100" cy="116" r="3.5" fill="${N}"/><circle cx="100" cy="130" r="3.5" fill="${N}"/><path d="M68 112 L34 92 M44 98 L36 84 M132 112 L166 92 M156 98 L164 84" stroke="${N}" stroke-width="4" stroke-linecap="round"/>`,
    'Perfume': Y => `<rect x="88" y="30" width="24" height="28" rx="4" fill="${Y}"/><rect x="94" y="56" width="12" height="14" fill="${G}"/><rect x="50" y="70" width="100" height="112" rx="20" fill="${P}"/><rect x="60" y="82" width="16" height="86" rx="8" fill="#FFFFFF" opacity="0.35"/><rect x="76" y="116" width="50" height="32" rx="5" fill="${W}"/><rect x="86" y="128" width="30" height="4" rx="2" fill="${N}"/><rect x="92" y="136" width="18" height="3" rx="1.5" fill="${N}"/><path d="M100 68 L72 54 L74 84Z" fill="${R}"/><path d="M100 68 L128 54 L126 84Z" fill="${R}"/><circle cx="100" cy="68" r="7" fill="${B}"/>`,
    'Botella': Y => `<rect x="90" y="14" width="20" height="18" rx="3" fill="${R}"/><rect x="92" y="30" width="16" height="38" fill="${N}"/><path d="M92 66 Q60 80 60 106 V180 Q60 188 68 188 H132 Q140 188 140 180 V106 Q140 80 108 66Z" fill="${N}"/><rect x="66" y="96" width="10" height="74" rx="5" fill="#FFFFFF" opacity="0.15"/><rect x="66" y="120" width="68" height="44" rx="5" fill="${Y}"/><rect x="78" y="134" width="44" height="5" rx="2" fill="${N}"/><rect x="86" y="145" width="28" height="4" rx="2" fill="${N}"/><path d="M100 56 L80 46 L82 66Z" fill="${R}"/><path d="M100 56 L120 46 L118 66Z" fill="${R}"/><circle cx="100" cy="56" r="6" fill="${B}"/>`,
    'Chocolate': Y => `<rect x="50" y="26" width="100" height="140" rx="6" fill="${K}"/><rect x="58" y="34" width="38" height="30" rx="3" fill="${K2}"/><rect x="104" y="34" width="38" height="30" rx="3" fill="${K2}"/><rect x="58" y="70" width="38" height="30" rx="3" fill="${K2}"/><rect x="104" y="70" width="38" height="30" rx="3" fill="${K2}"/><path d="M46 104 L56 96 L66 104 L76 96 L86 104 L96 96 L106 104 L116 96 L126 104 L136 96 L146 104 L154 98 V112 H46Z" fill="${Y}"/><rect x="46" y="110" width="108" height="72" rx="4" fill="${R}"/><circle cx="100" cy="146" r="20" fill="${W}"/><path d="M100 132 L104 142 L114 142 L106 148 L109 158 L100 152 L91 158 L94 148 L86 142 L96 142Z" fill="${R}"/>`,
    'Ferry': Y => `<path d="M22 162 Q36 152 50 162 Q64 172 78 162 Q92 152 106 162 Q120 172 134 162 Q148 152 162 162 Q176 172 190 162" stroke="${L}" stroke-width="5" stroke-linecap="round"/><path d="M26 122 H176 L162 148 H40Z" fill="${N}"/><rect x="26" y="116" width="150" height="9" fill="${R}"/><path d="M50 116 V94 Q50 86 58 86 H140 Q156 86 162 102 L166 116Z" fill="${W}"/><path d="M70 86 V72 Q70 66 76 66 H124 Q134 66 138 76 L142 86Z" fill="${W}"/><rect x="60" y="97" width="94" height="10" rx="5" fill="${C}"/><rect x="80" y="73" width="50" height="8" rx="4" fill="${C}"/><path d="M98 66 L114 36 L128 66Z" fill="${R}"/><circle cx="114" cy="36" r="6" fill="${W}"/><rect x="94" y="62" width="38" height="8" rx="4" fill="${W}"/>`,
    'Galleta corazón': Y => `<path d="M100 172 L44 114 Q22 88 44 64 Q72 42 100 74 Q128 42 156 64 Q178 88 156 114Z" fill="${R}"/><path d="M100 156 L54 108 Q38 90 54 74 Q74 58 100 86 Q126 58 146 74 Q162 90 146 108Z" stroke="${W}" stroke-width="5" stroke-linejoin="round"/>`,
    'Gorro': Y => `<path d="M44 150 Q60 70 110 46 Q150 34 160 92 L146 96 Q138 66 118 72 Q92 96 96 150Z" fill="${R}"/><circle cx="152" cy="104" r="16" fill="${W}"/><rect x="36" y="138" width="128" height="30" rx="15" fill="${W}"/>`,
    'Mate': Y => `<path d="M112 84 L140 20" stroke="${W}" stroke-width="7" stroke-linecap="round"/><rect x="134" y="14" width="14" height="8" rx="3" fill="${W}"/><path d="M62 86 Q52 152 80 174 Q100 188 120 174 Q148 152 138 86Z" fill="${C}"/><rect x="56" y="78" width="88" height="14" rx="7" fill="${Y}"/><path d="M76 120 Q100 132 124 120" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M100 104 L80 94 L82 114Z" fill="${R}"/><path d="M100 104 L120 94 L118 114Z" fill="${R}"/><circle cx="100" cy="104" r="6" fill="${B}"/>`,
    'Estrella': Y => `<path d="M100 20 L120 72 L176 74 L132 108 L148 162 L100 130 L52 162 L68 108 L24 74 L80 72Z" fill="${Y}"/><path d="M100 46 L112 78 L146 80 L120 100 L128 132 L100 114" fill="#FFFFFF" opacity="0.25"/>`,
  };
  const out = {};
  for (const [k, f] of Object.entries(src))
    out[k] = `<svg width="1000" height="1000" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">${f(Yof[k] || W)}</svg>`;
  return out;
})();
const IMG = {};
let cargadas = null;
export function cargarIlustraciones() {
  if (!cargadas) cargadas = Promise.all(Object.entries(SVG).map(([k, s]) => new Promise((ok, mal) => {
    const im = new Image(); im.onload = () => { IMG[k] = im; ok(); }; im.onerror = mal;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  })));
  return cargadas;
}
// Fraunces para el nombre del producto y el cierre del video
export async function cargarFuentes() {
  if (!document.getElementById('f-fraunces')) {
    const l = document.createElement('link'); l.id = 'f-fraunces'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,900;1,600&display=swap';
    document.head.append(l);
    await new Promise(ok => { l.onload = ok; l.onerror = ok; setTimeout(ok, 6000); });
  }
  try { await Promise.all(['900 100px Fraunces', 'italic 600 100px Fraunces'].map(f => document.fonts.load(f))); } catch (_) { }
}

// ---------- utilidades ----------
const cl = x => Math.max(0, Math.min(1, x));
const back = x => { x = cl(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
function hash(a, b) { let x = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); x ^= x >>> 16; return (x >>> 0) / 4294967296; }
const ANIM = { 'Bola': 'swing', 'Media': 'swing', 'Estrella': 'twinkle', 'Copo': 'spin', 'Ferry': 'rock', 'Esfera faro': 'rock', 'Muñeco': 'rock', 'Árbol': 'twinkle' };

// ilustración centrada en (cx, cy); t = segundo del video (null = quieta)
export function icono(ctx, nombre, cx, cy, size, t = null, ph = 0, escala = 1) {
  const im = IMG[nombre]; if (!im || escala <= 0) return;
  const a = ANIM[nombre] || 'bob', s = size * escala, tt = t ?? 0, mov = t != null;
  ctx.save(); ctx.translate(cx, cy);
  if (mov && a === 'bob') ctx.translate(0, Math.sin(2 * Math.PI * tt / 2 + ph) * size * 0.03);
  if (mov && a === 'swing') { ctx.translate(0, -s / 2); ctx.rotate(Math.sin(2 * Math.PI * tt / 2.5 + ph) * 0.09); ctx.translate(0, s / 2); }
  if (mov && a === 'twinkle') { const k = 1 + 0.05 * Math.sin(2 * Math.PI * tt / 2 + ph); ctx.scale(k, k); }
  if (mov && a === 'spin') ctx.rotate(2 * Math.PI * tt / 10 + ph);
  if (mov && a === 'rock') { ctx.translate(0, s / 2); ctx.rotate(Math.sin(2 * Math.PI * tt / 2.5 + ph) * 0.05); ctx.translate(0, -s / 2); }
  ctx.drawImage(im, -s / 2, -s / 2, s, s);
  ctx.restore();
}
// módulo: cuadrado de color con una ilustración; en el video entra con un pop (ini = segundo de entrada)
function modulo(ctx, x, y, S, color, nombre, t, ini, ph) {
  const p = t == null ? 1 : back((t - ini) / 0.55); if (p <= 0.001) return;
  const cx = x + S / 2, cy = y + S / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(p, p); ctx.translate(-cx, -cy);
  ctx.beginPath(); ctx.rect(x, y, S, S); ctx.clip();
  ctx.fillStyle = color; ctx.fillRect(x, y, S, S);
  icono(ctx, nombre, cx, cy, S * 0.68, t, ph, t == null ? 1 : back((t - ini - 0.2) / 0.5));
  ctx.restore();
}
const { NAVY, COB, COR, ROS, NIE, NV } = PAL;
// Módulos en las esquinas (no tocan la foto, los textos ni el logo).
// H = alto del formato; sinArribaIzq = hay un sello de ocasión en esa esquina
export function modulos(ctx, H, t = null, sinArribaIzq = false) {
  const S = 400, W = 5775;
  if (!sinArribaIzq) {
    modulo(ctx, 0, 0, S, COR, 'Estrella', t, 0.10, 0);
    modulo(ctx, S, 0, S, NAVY, 'Copo', t, 0.18, 1);
    modulo(ctx, 0, S, S, ROS, 'Regalo', t, 0.26, 2);
  }
  modulo(ctx, 0, H - 2 * S, S, COB, 'Esfera faro', t, 0.34, 3);
  modulo(ctx, 0, H - S, S, NIE, 'Ferry', t, 0.42, 4);
  modulo(ctx, S, H - S, S, ROS, 'Árbol', t, 0.50, 5);
  modulo(ctx, W - 2 * S, 0, S, NIE, 'Bola', t, 0.30, 6);
  modulo(ctx, W - S, 0, S, COB, 'Gorro', t, 0.38, 7);
}

// Fondo del tamaño de fondo.jpg (2310 × 1540 = la mesa a escala 0,4, de y −302 a 3548):
// nieve clara, puntitos de nieve fuera de la zona de textos y las dos líneas de siempre en azul noche
export function fondo(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), k = w / 2310;
  g.fillStyle = NV; g.fillRect(0, 0, w, h);
  g.scale(k, k);
  g.fillStyle = 'rgba(27,36,73,0.09)';
  for (let i = 0; i < 230; i++) {
    const x = hash(i, 1) * 2310, y = hash(i, 2) * 1540;
    if (x > 735 && x < 2265 && y > 275 && y < 1250) continue;
    g.beginPath(); g.arc(x, y, 3 + hash(i, 3) * 8, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = NAVY; g.fillRect(753, 287, 1488, 6); g.fillRect(753, 1230, 1488, 6);
  return c;
}
