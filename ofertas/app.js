import { cargarRecursos, ejemploProducto, dibujar, DW, FORMATOS, SELLOS, ponerSelloPropio, ponerTema, FUENTES, ESTILOS_FONDO, DEMO } from './render.js';
import { blobAImagen, blobDesdeURL, quitarFondoLiso, quitarFondoIA, recortar, marcar, aCanvas, buscarEnGoogle } from './imagen.js';
import { generarVideo } from './video.js';
import { CONFIG } from './config.js';
import { registrar } from './registro.js';
// datos que acompañan cada registro de uso (nada personal)
const uso = extra => ({ demo: DEMO, plantilla: D.plantilla, tamano: D.tamano, marca: !!D.marca, ...extra });

const JSPDF = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm';
// la demo guarda sus datos aparte, para no mezclarse con la versión real en el mismo navegador
const PRE = DEMO ? 'coex-demo-' : 'coex-ofertas-';
const CLAVE_LS = PRE + 'v1', FOTO_LS = PRE + 'foto-v1', CONF_LS = PRE + 'conf-v1', SELLO_LS = PRE + 'sello-v1';
// La demo usa una marca de ejemplo inventada: nunca muestra la marca Colonia Express
const CONTACTO = 'matias@somosmercurias.com';
const MARCA_DEMO = { id: 'demo', nombre: 'Mercado Aurora', prim: '#5B2A86', acc: '#F29F05', logo: 'assets/logo-demo.png',
  eslogan: 'Tu mercado de todos los días', fuente: 'Poppins', fondo: 'clasico' };
if (DEMO) {
  document.documentElement.classList.add('es-demo');
  document.title = 'Tarjetas de ofertas · Versión de prueba';
  document.querySelector('h1').firstChild.textContent = 'Tarjetas de ofertas · Versión de prueba';
}
const $ = s => document.querySelector(s);

const INICIAL = {
  plantilla: 'antes', titulo: 'Buffalo Trace', sub: 'Bourbon 1L', moneda: 'U$S',
  antes: '34', oferta: '28', rotAntes: 'Antes', rotOferta: 'Oferta',
  rotUnidad: 'Unidad', unidad: '8',
  mecanica: '', tachar: false, pie: '',
  sello: 'bolsa', selloEstilo: '1', sellosPropios: [], marcas: [], marca: '', selloL1: '', selloL2: '', fotoMarca: false, tamano: '15x10',
  promos: [{ q: '2', p: '12' }, { q: '3', p: '18' }, { q: '4', p: '20' }, { q: '', p: '' }],
  foto: { zoom: 1, dx: 0, dy: 0 }, modoFondo: 'ia',
};
let D = structuredClone(INICIAL);
let producto = null;     // canvas recortado y sin fondo
let fuente = null;       // imagen original (para volver a procesar con otro modo de fondo)
let vistaFmt = 'pantalla';
let videoBlob = null;

function estado(txt, tipo = '') { const e = $('#estado'); e.textContent = txt; e.className = 'estado ' + tipo; }
function ocupado(txt) { const o = $('#ocupado'); o.hidden = !txt; o.textContent = txt || ''; }

// ---------- guardar en el dispositivo ----------
function guardar() { try { localStorage.setItem(CLAVE_LS, JSON.stringify(D)); } catch (_) { } }
function guardarFoto() {
  try { if (producto) localStorage.setItem(FOTO_LS, producto.toDataURL('image/png')); else localStorage.removeItem(FOTO_LS); }
  catch (_) { try { localStorage.setItem(FOTO_LS, producto.toDataURL('image/webp', 0.9)); } catch (__) { localStorage.removeItem(FOTO_LS); } }
}
function conf() {
  let g = {}; try { g = JSON.parse(localStorage.getItem(CONF_LS) || '{}'); } catch (_) { }
  if (DEMO) return { url: '', clave: '' }; // la demo nunca usa el Apps Script real
  return { url: CONFIG.SCRIPT_URL || g.url || '', clave: g.clave || '' };
}

// ---------- dibujo ----------
let pedido = false;
function redibujar() {
  if (pedido) return; pedido = true;
  requestAnimationFrame(() => {
    pedido = false;
    const fmt = vistaFmt === 'pantalla' ? 'pantalla' : D.tamano;
    const cv = $('#vista'); const F = FORMATOS[fmt];
    const w = 1600, h = Math.round(w * F.h / DW);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    dibujar(cv.getContext('2d'), D, fmt, null, producto);
  });
}
function miniaturas() {
  document.querySelectorAll('canvas[data-mini]').forEach(c => dibujar(c.getContext('2d'), { ...D, plantilla: c.dataset.mini }, 'pantalla', null, producto));
}
function renderFijo(formato, ancho) {
  const c = document.createElement('canvas'); c.width = ancho; c.height = Math.round(ancho * FORMATOS[formato].h / DW);
  dibujar(c.getContext('2d'), D, formato, null, producto); return c;
}

// ---------- formulario ----------
function mostrarSegunPlantilla() {
  document.querySelectorAll('[data-solo]').forEach(el => { el.hidden = !el.dataset.solo.split(' ').includes(D.plantilla); });
}
function volcarFormulario() {
  document.querySelectorAll('[data-k]').forEach(i => { i.value = D[i.dataset.k] ?? ''; });
  document.querySelectorAll('[data-c]').forEach(i => { i.checked = !!D[i.dataset.c]; });
  document.querySelector(`input[name=plantilla][value=${D.plantilla}]`).checked = true;
  document.querySelector(`input[name=fondo][value=${D.modoFondo}]`).checked = true;
  (document.querySelector(`input[name=tamano][value="${D.tamano}"]`) || {}).checked = true;
  listaSellos(); mostrarSello(); notaImp(); listaMarcas();
  $('#promos').innerHTML = '';
  D.promos.forEach((p, i) => {
    const f = document.createElement('div'); f.className = 'promo-fila';
    f.innerHTML = `<input type="text" aria-label="Cantidad promoción ${i + 1}" placeholder="ej. 2" value="${esc(p.q)}" data-pi="${i}" data-pk="q">
                   <input type="text" aria-label="Precio promoción ${i + 1}" placeholder="ej. 12" inputmode="decimal" value="${esc(p.p)}" data-pi="${i}" data-pk="p">`;
    $('#promos').append(f);
  });
  $('#f-zoom').value = Math.round((D.foto.zoom || 1) * 100); $('#f-dx').value = D.foto.dx || 0; $('#f-dy').value = D.foto.dy || 0;
  notaFondo(); mostrarSegunPlantilla();
}
const esc = s => (s ?? '').toString().replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function notaFondo() {
  $('#nota-fondo').textContent = {
    ia: 'Recorta el producto de cualquier fondo. La primera vez tarda un poco más (descarga el recortador, ~40 MB).',
    liso: 'Instantáneo. Ideal para fotos de producto sobre fondo blanco o de un solo color.',
    no: 'Usa la imagen tal cual (para PNG que ya vienen sin fondo).',
  }[D.modoFondo];
}

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.k) { D[t.dataset.k] = t.value; }
  else if (t.dataset.sp) {
    const x = selloActual(); if (!x) return;
    x[t.dataset.sp] = t.value;
    if (t.dataset.sp === 'emoji') x.icono = t.value.trim() ? 'emoji' : (x.icono === 'emoji' ? 'estrellas' : x.icono);
    miniDebounce();
  }
  else if (t.dataset.c) { D[t.dataset.c] = t.checked; miniDebounce(); }
  else if (t.dataset.pi) { D.promos[+t.dataset.pi][t.dataset.pk] = t.value; }
  else if (t.name === 'plantilla') { D.plantilla = t.value; mostrarSegunPlantilla(); }
  else if (t.name === 'tamano') { D.tamano = t.value; notaImp(); verFormato('impresion'); }
  else if (t.name === 'selloEstilo') { D.selloEstilo = t.value; miniDebounce(); }
  else if (t.id === 'sello') { D.sello = t.value; mostrarSello(); miniDebounce(); }
  else if (t.id === 'f-zoom') D.foto.zoom = t.value / 100;
  else if (t.id === 'f-dx') D.foto.dx = +t.value;
  else if (t.id === 'f-dy') D.foto.dy = +t.value;
  else return;
  invalidarVideo(); guardar(); redibujar();
  if (t.dataset.k === 'titulo' || t.dataset.k === 'sub' || t.dataset.pi || t.dataset.k) miniDebounce();
});
let tMini; function miniDebounce() { clearTimeout(tMini); tMini = setTimeout(miniaturas, 400); }
document.addEventListener('change', e => {
  if (e.target.name === 'fondo') { D.modoFondo = e.target.value; notaFondo(); guardar(); if (fuente) procesar(); }
});
$('#b-centrar').onclick = () => { D.foto = { zoom: 1, dx: 0, dy: 0 }; volcarFormulario(); guardar(); invalidarVideo(); redibujar(); };

function mostrarSello() {
  $('#sello-texto').hidden = D.sello !== 'texto';
  $('#sello-imagen').hidden = D.sello !== 'imagen';
  $('#sello-estilo').hidden = ['bolsa', 'ninguno', 'imagen'].includes(D.sello);
  const x = selloActual(); $('#sello-propio').hidden = !x;
  if (x) document.querySelectorAll('[data-sp]').forEach(i => { i.value = x[i.dataset.sp] ?? ''; });
  (document.querySelector(`input[name=selloEstilo][value="${D.selloEstilo || 1}"]`) || {}).checked = true;
}
function notaImp() {
  const F = FORMATOS[D.tamano] || FORMATOS['15x10'];
  $('#nota-imp').textContent = `Tamaño exacto ${F.nombre}. Al imprimir elegí ese tamaño de papel y escala 100 % (sin márgenes).`;
}
function listaSellos() {
  const fijos = Object.entries(SELLOS).filter(([v]) => !(DEMO && v === 'imagen')).map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  const propios = (D.sellosPropios || []).map(x => `<option value="p:${x.id}">★ ${esc(x.nombre)}</option>`).join('');
  $('#sello').innerHTML = fijos + (propios ? `<optgroup label="Creados por ustedes">${propios}</optgroup>` : '');
  $('#sello').value = D.sello;
}
const selloActual = () => (D.sellosPropios || []).find(x => 'p:' + x.id === D.sello);
function usarSelloNuevo(t) {
  const x = { ...t, id: Date.now().toString(36) };
  D.sellosPropios = [...(D.sellosPropios || []), x];
  D.sello = 'p:' + x.id; D.selloEstilo = String(t.estilo || D.selloEstilo || 1);
  listaSellos(); mostrarSello(); guardar(); invalidarVideo(); redibujar(); miniaturas();
}
// subir un diseño propio: elige "Logo / imagen propia" y abre el selector de archivo
$('#b-subir-sello').onclick = () => {
  D.sello = 'imagen'; listaSellos(); mostrarSello(); guardar(); redibujar();
  $('#sello-archivo').click();
};
$('#b-mano').onclick = () => {
  const desc = $('#ia-desc').value.trim();
  usarSelloNuevo({ nombre: desc || 'Sello nuevo', l1: 'Especial', l2: desc ? desc.split(/\s+/).slice(-1)[0] : 'Oferta', c1: '#2E6AC0', c2: '#123A80', acc: '#FFD86B', icono: 'estrellas', emoji: '', estilo: +D.selloEstilo || 1 });
  $('#ia-estado').textContent = 'Sello creado: cambiá textos y colores abajo.'; $('#ia-estado').className = 'estado ok';
};
$('#b-borrar-sello').onclick = () => {
  const x = selloActual(); if (!x || !confirm(`¿Borrar el sello "${x.nombre}"?`)) return;
  D.sellosPropios = D.sellosPropios.filter(y => y !== x); D.sello = 'bolsa';
  listaSellos(); mostrarSello(); guardar(); invalidarVideo(); redibujar(); miniaturas();
};
$('#sello-archivo').onchange = e => intentar(async () => {
  const f = e.target.files[0]; if (!f) return;
  const img = await blobAImagen(f); const c = recortar(aCanvas(img, 900));
  ponerSelloPropio(c);
  try { localStorage.setItem(SELLO_LS, c.toDataURL('image/png')); } catch (_) { }
  invalidarVideo(); redibujar(); miniaturas(); estado('Logo cargado ✓', 'ok');
});

// ---------- diseños de marca (colores + logo), guardados como plantillas ----------
const marcaActual = () => (D.marcas || []).find(m => m.id === D.marca);
const logos = new Map(); // id -> imagen del logo ya cargada
async function aplicarMarca() {
  const m = marcaActual();
  let logo = null;
  if (m && m.logo) { logo = logos.get(m.id + m.logo.length); if (!logo) { logo = await blobAImagen(await (await fetch(m.logo)).blob()); logos.set(m.id + m.logo.length, logo); } }
  await ponerTema(m ? m : null, logo);
  $('#marca-actual').textContent = m ? (m.nombre || 'Sin nombre') : 'Original';
  $('#marca-borrar').hidden = !m || (DEMO && m.id === 'demo');
}
$('#marca-fuente').innerHTML = Object.keys(FUENTES).map(f => `<option value="${f}" style="font-family:'${f}'">${f}</option>`).join('');
$('#marca-fondo').innerHTML = Object.entries(ESTILOS_FONDO).map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
function listaMarcas() {
  $('#marca').innerHTML = (DEMO ? '' : '<option value="">Original (Colonia Express)</option>') +
    (D.marcas || []).map(m => `<option value="${m.id}">${esc(m.nombre || 'Sin nombre')}</option>`).join('');
  $('#marca').value = D.marca || '';
  const m = marcaActual(); $('#marca-editor').hidden = !m;
  if (m) {
    document.querySelectorAll('[data-m]').forEach(i => { i.value = m[i.dataset.m] ?? ''; });
    $('#marca-fuente').value = m.fuente || 'Montserrat'; $('#marca-fondo').value = m.fondo || 'clasico';
    $('#marca-logo-nota').textContent = m.logo ? 'Logo cargado ✓' : 'Sin logo';
  }
}
async function marcaCambio(lista = true) {
  await aplicarMarca(); if (lista) listaMarcas();
  guardar(); invalidarVideo(); redibujar(); miniaturas();
}
$('#marca').onchange = e => { D.marca = e.target.value || (DEMO ? 'demo' : ''); marcaCambio(); };
$('#marca-nueva').onclick = () => {
  registrar('marca_nueva', uso());
  const m = { id: 'm' + Date.now().toString(36), nombre: 'Mi marca', prim: '#1B7F5A', acc: '#F28C28', logo: '', eslogan: '', fuente: 'Montserrat', fondo: 'clasico' };
  D.marcas = [...(D.marcas || []), m]; D.marca = m.id; marcaCambio();
  $('#marca-det').open = true; setTimeout(() => document.querySelector('[data-m=nombre]').select(), 50);
};
$('#marca-borrar').onclick = () => {
  const m = marcaActual(); if (!m || !confirm(`¿Borrar el diseño "${m.nombre}"?`)) return;
  D.marcas = D.marcas.filter(x => x !== m); D.marca = DEMO ? 'demo' : ''; marcaCambio();
};
let tMarca;
document.querySelectorAll('[data-m]').forEach(i => i.addEventListener('input', () => {
  const m = marcaActual(); if (!m) return;
  m[i.dataset.m] = i.value;
  if (i.dataset.m === 'nombre') { $('#marca').selectedOptions[0].textContent = i.value || 'Sin nombre'; $('#marca-actual').textContent = i.value || 'Sin nombre'; }
  clearTimeout(tMarca); tMarca = setTimeout(() => marcaCambio(false), i.tagName === 'SELECT' ? 0 : i.type === 'color' ? 120 : 400);
}));
$('#marca-logo').onchange = e => intentar(async () => {
  const f = e.target.files[0]; const m = marcaActual(); if (!f || !m) return;
  const c = recortar(aCanvas(await blobAImagen(f), 900));
  m.logo = c.toDataURL('image/png'); e.target.value = '';
  await marcaCambio(); estado('Logo cargado ✓', 'ok');
});
$('#marca-bajar').onclick = () => {
  const m = marcaActual();
  if (m) registrar('marca_descarga', uso());
  if (!m) { estado('Elegí o creá un diseño de marca para descargarlo.', 'error'); return; }
  const { id, ...datos } = m;
  descargar(new Blob([JSON.stringify({ tipo: 'plantilla-de-marca', version: 1, ...datos }, null, 1)], { type: 'application/json' }),
    `plantilla_${(m.nombre || 'marca').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}.json`);
};
$('#marca-cargar').onchange = e => intentar(async () => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  const j = JSON.parse(await f.text());
  const color = c => /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : null;
  if (j.tipo !== 'plantilla-de-marca' || !color(j.prim) || !color(j.acc)) throw new Error('Ese archivo no es una plantilla de marca.');
  const m = { id: 'm' + Date.now().toString(36), nombre: String(j.nombre || 'Marca').slice(0, 40), prim: j.prim, acc: j.acc,
    logo: /^data:image\//.test(j.logo || '') ? j.logo : '', eslogan: String(j.eslogan || '').slice(0, 60),
    fuente: FUENTES[j.fuente] ? j.fuente : 'Montserrat', fondo: ESTILOS_FONDO[j.fondo] ? j.fondo : 'clasico' };
  const igual = (D.marcas || []).find(x => x.nombre === m.nombre); // misma marca: se actualiza en lugar de repetirse
  if (igual) { Object.assign(igual, { ...m, id: igual.id }); D.marca = igual.id; } else { D.marcas = [...(D.marcas || []), m]; D.marca = m.id; }
  await marcaCambio();
  $('#marca-det').open = true; estado(`Plantilla "${m.nombre}" cargada ✓`, 'ok');
});

// ---------- pestañas de vista ----------
function verFormato(f) {
  vistaFmt = f;
  $('#v-pantalla').setAttribute('aria-selected', f === 'pantalla');
  $('#v-impresion').setAttribute('aria-selected', f === 'impresion');
  redibujar();
}
$('#v-pantalla').onclick = () => verFormato('pantalla');
$('#v-impresion').onclick = () => verFormato('impresion');

// ---------- foto del producto ----------
async function usarFuente(blob) {
  if (!blob || !blob.type.startsWith('image/')) throw new Error('Eso no es una imagen.');
  fuente = await blobAImagen(blob);
  await procesar();
}
async function procesar() {
  if (!fuente) return;
  try {
    let c;
    if (D.modoFondo === 'ia') {
      ocupado('Quitando el fondo…');
      c = await quitarFondoIA(fuente, txt => ocupado(txt));
    } else if (D.modoFondo === 'liso') {
      ocupado('Quitando el fondo…'); await new Promise(r => setTimeout(r, 30));
      c = quitarFondoLiso(fuente);
    } else c = aCanvas(fuente, 2000);
    producto = recortar(c);
    D.foto = { zoom: 1, dx: 0, dy: 0 }; volcarFormulario();
    guardar(); guardarFoto(); invalidarVideo(); redibujar(); miniaturas();
    estado('Foto lista ✓', 'ok');
  } catch (err) {
    console.error(err);
    estado(D.modoFondo === 'ia' ? 'No se pudo recortar con IA: probá "Fondo blanco".' : 'No se pudo procesar la foto.', 'error');
  } finally { ocupado(''); }
}
async function intentar(fn) { try { await fn(); } catch (err) { console.error(err); estado(err.message || 'Algo salió mal.', 'error'); ocupado(''); } }

$('#b-google').onclick = () => buscarEnGoogle([D.titulo, D.sub].filter(Boolean).join(' '));
$('#archivo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) intentar(() => usarFuente(f)); };
$('#b-url').onclick = () => intentar(async () => {
  const u = $('#url').value; if (!u) return;
  ocupado('Trayendo la imagen…');
  await usarFuente(await blobDesdeURL(u, conf().url));
  $('#url').value = '';
});
$('#url').addEventListener('keydown', e => { if (e.key === 'Enter') $('#b-url').click(); });
$('#b-pegar').onclick = () => intentar(async () => {
  if (!navigator.clipboard || !navigator.clipboard.read) throw new Error('Este navegador no deja leer el portapapeles con el botón: usá Ctrl+V (o subí la foto).');
  const items = await navigator.clipboard.read();
  for (const it of items) {
    const tipo = it.types.find(t => t.startsWith('image/'));
    if (tipo) return usarFuente(await it.getType(tipo));
    if (it.types.includes('text/plain')) {
      const txt = (await (await it.getType('text/plain')).text()).trim();
      if (/^(https?:|data:image)/.test(txt)) { ocupado('Trayendo la imagen…'); return usarFuente(await blobDesdeURL(txt, conf().url)); }
    }
  }
  throw new Error('No hay ninguna imagen copiada.');
});
document.addEventListener('paste', e => {
  if (e.target.matches('input[type=text], input[type=password]')) return; // pegar texto en un campo es normal
  const items = [...(e.clipboardData?.items || [])];
  const img = items.find(i => i.type.startsWith('image/'));
  if (img) { e.preventDefault(); intentar(() => usarFuente(img.getAsFile())); return; }
  const txt = e.clipboardData?.getData('text/plain')?.trim();
  if (txt && /^(https?:|data:image)/.test(txt) && e.target.id !== 'c-url') {
    e.preventDefault(); intentar(async () => { ocupado('Trayendo la imagen…'); await usarFuente(await blobDesdeURL(txt, conf().url)); });
  }
});
const lienzo = $('#lienzo');
['dragenter', 'dragover'].forEach(ev => lienzo.addEventListener(ev, e => { e.preventDefault(); lienzo.classList.add('soltar'); }));
['dragleave', 'drop'].forEach(ev => lienzo.addEventListener(ev, () => lienzo.classList.remove('soltar')));
lienzo.addEventListener('drop', e => {
  e.preventDefault();
  const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/'));
  if (f) return intentar(() => usarFuente(f));
  const u = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
  if (u) intentar(async () => { ocupado('Trayendo la imagen…'); await usarFuente(await blobDesdeURL(u.split('\n')[0], conf().url)); });
});

// ---------- impresión y PDF ----------
const nombreArchivo = ext => `oferta_${(D.titulo + ' ' + D.sub).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'producto'}_${new Date().toISOString().slice(0, 10)}.${ext}`;
const IMP_PPP = 400;
const impAncho = () => Math.round(FORMATOS[D.tamano].mm[0] / 25.4 * IMP_PPP);

$('#b-imprimir').onclick = async () => {
  const img = $('#img-imp');
  const [w, h] = FORMATOS[D.tamano].mm;
  img.src = renderFijo(D.tamano, impAncho()).toDataURL('image/jpeg', 0.95);
  await img.decode();
  document.documentElement.style.setProperty('--imp-w', w + 'mm'); document.documentElement.style.setProperty('--imp-h', h + 'mm');
  let pg = document.getElementById('estilo-pagina');
  if (!pg) { pg = document.createElement('style'); pg.id = 'estilo-pagina'; document.head.append(pg); }
  pg.textContent = `@page { size:${w}mm ${h}mm; margin:0; }`;
  registrar('imprimir', uso());
  window.print();
};
$('#b-pdf').onclick = () => intentar(async () => {
  estado('Armando el PDF…');
  const { jsPDF } = await import(JSPDF);
  const [w, h] = FORMATOS[D.tamano].mm;
  // Hoja A4 con la tarjeta a tamaño real en el centro y marcas de corte: así el visor o la impresora
  // no la agrandan para llenar la página (pasaba con un PDF del mismo tamaño que la tarjeta).
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const PW = 210, PH = 297, x = (PW - w) / 2, y = (PH - h) / 2;
  pdf.addImage(renderFijo(D.tamano, impAncho()).toDataURL('image/jpeg', 0.95), 'JPEG', x, y, w, h);
  pdf.setDrawColor(0); pdf.setLineWidth(0.2);
  const m = 3, L = 7; // separación y largo de las marcas de corte
  for (const cx of [x, x + w]) for (const cy of [y, y + h]) {
    const dx = cx === x ? -1 : 1, dy = cy === y ? -1 : 1;
    pdf.line(cx + dx * m, cy, cx + dx * (m + L), cy);
    pdf.line(cx, cy + dy * m, cx, cy + dy * (m + L));
  }
  pdf.setFontSize(9); pdf.setTextColor(110);
  pdf.text(`Tarjeta de ${FORMATOS[D.tamano].nombre}. Imprimir en A4 al 100% (tamaño real) y recortar por las marcas.`, PW / 2, y + h + 18, { align: 'center' });
  pdf.save(nombreArchivo(`${D.tamano}.pdf`));
  registrar('pdf', uso());
  estado('PDF descargado ✓', 'ok');
});
$('#b-jpg').onclick = () => {
  registrar('jpg', uso({ tamano: 'pantalla' }));
  renderFijo('pantalla', 1920).toBlob(b => descargar(b, nombreArchivo('jpg')), 'image/jpeg', 0.93);
};
function descargar(blob, nombre) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// ---------- video ----------
function invalidarVideo() {
  if (!videoBlob) return;
  videoBlob = null; $('#v-acciones').hidden = true; $('#video').hidden = true;
  $('#v-estado').textContent = 'Cambiaste la tarjeta: generá el video de nuevo.'; $('#v-estado').className = 'estado';
}
$('#b-video').onclick = () => intentar(async () => {
  const b = $('#b-video'); b.disabled = true;
  const prog = $('#prog'); prog.hidden = false; const barra = prog.firstElementChild;
  $('#v-estado').textContent = 'Generando video…'; $('#v-estado').className = 'estado';
  try {
    videoBlob = await generarVideo(structuredClone(D), producto, p => { barra.style.width = Math.round(p * 100) + '%'; });
    const v = $('#video'); v.src = URL.createObjectURL(videoBlob); v.hidden = false; v.play().catch(() => { });
    const ext = videoBlob.type.includes('webm') ? 'webm' : 'mp4';
    registrar('video', uso({ tamano: 'pantalla' }));
    const a = $('#b-bajar'); a.href = v.src; a.download = nombreArchivo(ext); a.textContent = 'Descargar ' + ext.toUpperCase();
    $('#v-acciones').hidden = false;
    $('#v-estado').textContent = `Listo · ${(videoBlob.size / 1048576).toFixed(1)} MB`; $('#v-estado').className = 'estado ok';
  } finally { b.disabled = false; setTimeout(() => { prog.hidden = true; barra.style.width = 0; }, 600); }
});

function aBase64(blob) {
  return new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = mal; r.readAsDataURL(blob); });
}
// ---------- envío a Drive: a través de una ventanita de Google (pide iniciar sesión con una cuenta de Google) ----------
function abrirPuente(url) {
  const w = window.open(url + (url.includes('?') ? '&' : '?') + 'accion=puente', 'coex-puente', 'width=480,height=600');
  if (!w) throw new Error('El navegador bloqueó la ventana de Google. Permití las ventanas emergentes para esta página y probá de nuevo.');
  return w;
}
function hablarConPuente(w, mensaje, espera = 10 * 60000) {
  return new Promise((ok, mal) => {
    const pedido = Math.random().toString(36).slice(2);
    const t0 = Date.now(); let enviado = false, fin = false;
    const limpiar = () => { fin = true; clearInterval(reloj); window.removeEventListener('message', oir); };
    const reloj = setInterval(() => {
      if (fin) return;
      if (w.closed) { limpiar(); mal(new Error('Se cerró la ventana de Google antes de terminar.')); }
      else if (Date.now() - t0 > espera) { limpiar(); mal(new Error('Google tardó demasiado en responder.')); }
    }, 800);
    async function oir(ev) {
      let host = ''; try { host = new URL(ev.origin).hostname; } catch (_) { }
      if (!host.endsWith('.googleusercontent.com')) return;
      const d = ev.data || {};
      if (d.tipo === 'puente-listo' && !enviado) {
        enviado = true;
        try { ev.source.postMessage({ ...(await mensaje), pedido }, ev.origin); }
        catch (err) { limpiar(); mal(err); }
      } else if (d.tipo === 'resultado' && d.pedido === pedido) {
        limpiar(); d.ok ? ok(d) : mal(new Error(d.error || 'Error en Google'));
      }
    }
    window.addEventListener('message', oir);
  });
}
function faltaConfig() {
  $('#conf-envio').open = true; $('#c-url').focus();
  throw new Error('Falta configurar la dirección del Apps Script (abajo, en Configuración).');
}

function estadoVideo(t) { $('#v-estado').textContent = t; $('#v-estado').className = 'estado error'; }
if (DEMO) $('#b-enviar').textContent = '🔒 Enviar a pantallas';
$('#b-enviar').onclick = () => DEMO ? estadoVideo(`El envío automático a pantallas está disponible en la versión completa (consultas: ${CONTACTO}). En la prueba podés descargar el MP4.`) : intentar(async () => {
  const c = conf();
  if (!c.url) faltaConfig();
  if (!videoBlob) throw new Error('Primero generá el video.');
  const fechas = revisarFechas();
  const w = abrirPuente(c.url); // se abre ya, dentro del clic, para que el navegador no la bloquee
  const b = $('#b-enviar'); b.disabled = true;
  $('#v-estado').textContent = 'Se abrió una ventana de Google: si te lo pide, iniciá sesión. Subiendo…'; $('#v-estado').className = 'estado';
  try {
    const armar = (async () => {
      const b64 = await aBase64(videoBlob), TAM = 4 * 1024 * 1024, partes = [];
      for (let i = 0; i < b64.length; i += TAM) partes.push(b64.slice(i, i + TAM));
      return {
        tipo: 'video', clave: c.clave, partes,
        meta: {
          nombre: $('#b-bajar').download, mime: videoBlob.type,
          miniatura: renderFijo('pantalla', 1280).toDataURL('image/jpeg', 0.85).split(',')[1],
          titulo: [D.titulo, D.sub].filter(Boolean).join(' — '), detalle: resumenPrecios(),
          publicacion: fechas.pub, baja: fechas.baja, observaciones: $('#f-obs').value.trim(),
        },
      };
    })();
    const j = await hablarConPuente(w, armar);
    $('#v-estado').innerHTML = `Enviado ✓ — <a href="${esc(j.url)}" target="_blank" rel="noopener">ver en Drive</a>`;
    $('#v-estado').className = 'estado ok';
    estado('Video enviado ✓', 'ok');
    registrar('enviar', uso({ tamano: 'pantalla' }));
  } catch (err) {
    $('#v-estado').textContent = 'No se envió: ' + err.message; $('#v-estado').className = 'estado error';
    throw err;
  } finally { b.disabled = false; }
});
// ---------- fechas en pantallas ----------
const fmtFecha = iso => iso ? iso.split('-').reverse().join('/') : '';
// Los casilleros visibles muestran dd/mm/aaaa siempre; el valor real (aaaa-mm-dd) queda en el input de fecha escondido
function fechaATexto(id) {
  const d = $('#' + id), t = $('#' + id + '-t');
  if (document.activeElement !== t) t.value = fmtFecha(d.value);
  t.classList.toggle('falta', d.classList.contains('falta'));
}
document.querySelectorAll('[data-fecha]').forEach(t => {
  const d = $('#' + t.dataset.fecha);
  t.addEventListener('input', () => {
    // pone las barras solas: 30112026 -> 30/11/2026
    const n = t.value.replace(/\D/g, '').slice(0, 8);
    t.value = [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');
    const m = t.value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const iso = m ? `${m[3]}-${m[2]}-${m[1]}` : '';
    const ok = iso && !isNaN(new Date(iso + 'T12:00')) && new Date(iso + 'T12:00').getDate() === +m[1];
    if (ok || !n) { d.value = ok ? iso : ''; d.dispatchEvent(new Event('change', { bubbles: true })); }
    t.classList.toggle('falta', !!n && !ok && n.length === 8);
  });
  t.addEventListener('blur', () => fechaATexto(t.dataset.fecha));
  d.addEventListener('change', () => setTimeout(() => fechaATexto(t.dataset.fecha)));
});
document.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => {
  const d = $('#' + b.dataset.cal);
  try { d.showPicker(); } catch (_) { d.focus(); d.click(); }
});
function revisarFechas() {
  const p = $('#f-pub'), b = $('#f-baja');
  p.classList.toggle('falta', !p.value); b.classList.toggle('falta', !b.value || (p.value && b.value < p.value));
  fechaATexto('f-pub'); fechaATexto('f-baja');
  const error = m => { $('#v-estado').textContent = m; $('#v-estado').className = 'estado error'; $(p.value ? '#f-baja-t' : '#f-pub-t').focus(); throw new Error(m); };
  if (!p.value || !b.value) error('Completá la fecha de publicación y la fecha de baja (dd/mm/aaaa).');
  if (b.value < p.value) error('La fecha de baja no puede ser anterior a la de publicación.');
  return { pub: fmtFecha(p.value), baja: fmtFecha(b.value) };
}
['#f-pub', '#f-baja'].forEach(sel => $(sel).addEventListener('change', e => {
  e.target.classList.remove('falta');
  D.publicacion = $('#f-pub').value; D.baja = $('#f-baja').value;
  if (D.baja && D.publicacion && D.baja < D.publicacion) $('#f-baja').classList.add('falta');
  $('#f-baja').min = D.publicacion || '';
  guardar();
}));

$('#f-obs').addEventListener('input', e => { D.observaciones = e.target.value; guardar(); });

function resumenPrecios() {
  const m = D.moneda;
  if (D.plantilla === 'generica' || D.plantilla === 'marca') return `${D.mecanica || 'Oferta'}`;
  if (D.plantilla === 'cantidad') return `${D.rotUnidad} ${m} ${D.unidad} · ` + D.promos.filter(p => p.q || p.p).map(p => `${p.q}x ${m} ${p.p}`).join(' · ');
  return (D.mecanica ? `${D.mecanica} · ` : '') + `${D.rotAntes} ${m} ${D.antes}${D.tachar ? ' (tachado)' : ''} · ${D.rotOferta} ${m} ${D.oferta}`;
}

// ---------- configuración ----------
$('#c-probar').onclick = () => intentar(async () => {
  const url = $('#c-url').value.trim(), clave = $('#c-clave').value;
  localStorage.setItem(CONF_LS, JSON.stringify({ url, clave }));
  const s = $('#c-estado');
  if (!url) { s.textContent = 'Pegá la dirección del Apps Script.'; s.className = 'estado error'; return; }
  const w = abrirPuente(url);
  s.textContent = 'Se abrió una ventana de Google: si te lo pide, iniciá sesión…'; s.className = 'estado';
  try {
    const j = await hablarConPuente(w, Promise.resolve({ tipo: 'ping', clave }), 5 * 60000);
    s.textContent = `Conectado ✓ (los videos van a "${j.carpeta}")`; s.className = 'estado ok';
  } catch (err) { s.textContent = err.message; s.className = 'estado error'; }
});
$('#b-reset').onclick = async () => {
  if (!confirm('¿Borrar los textos, precios y la foto cargados en este dispositivo?')) return;
  localStorage.removeItem(CLAVE_LS); localStorage.removeItem(FOTO_LS);
  const { marcas, marca, sellosPropios } = D; // los diseños de marca y los sellos creados no se borran
  D = { ...structuredClone(INICIAL), marcas, marca, sellosPropios }; fuente = null; producto = marcar(await ejemploProducto());
  await aplicarMarca();
  volcarFormulario(); invalidarVideo(); redibujar(); miniaturas();
};

// ---------- inicio ----------
(async () => {
  try {
    await cargarRecursos();
    try { const g = JSON.parse(localStorage.getItem(CLAVE_LS) || 'null'); if (g) D = { ...structuredClone(INICIAL), ...g }; } catch (_) { }
    if (DEMO) {
      if (!(D.marcas || []).some(m => m.id === 'demo')) D.marcas = [structuredClone(MARCA_DEMO), ...(D.marcas || [])];
      if (!D.marcas.some(m => m.id === D.marca)) D.marca = 'demo';
    }
    if (DEMO) $('#marca-det').open = true; // en la demo, el diseño de marca es lo primero que se ve
    while (D.promos.length < 4) D.promos.push({ q: '', p: '' });
    const sp = localStorage.getItem(SELLO_LS);
    if (sp) ponerSelloPropio(await blobAImagen(await (await fetch(sp)).blob()));
    if (!FORMATOS[D.tamano] || D.tamano === 'pantalla') D.tamano = '15x10';
    const f = localStorage.getItem(FOTO_LS);
    producto = marcar(f ? await blobAImagen(await (await fetch(f)).blob()) : await ejemploProducto());
    const c = conf(); $('#c-url').value = c.url || ''; $('#c-clave').value = c.clave || '';
    // Con la dirección ya cargada en config.js no hace falta configurar nada: sólo iniciar sesión con Google al enviar
    if (CONFIG.SCRIPT_URL || DEMO) $('#conf-envio').hidden = true;
    if (DEMO && ['imagen'].includes(D.sello)) D.sello = 'bolsa';
    await aplicarMarca();
    volcarFormulario(); redibujar(); miniaturas();
    const hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    $('#f-pub').value = D.publicacion && D.publicacion >= hoy ? D.publicacion : hoy;
    $('#f-baja').value = D.baja && D.baja >= $('#f-pub').value ? D.baja : '';
    $('#f-baja').min = $('#f-pub').value;
    fechaATexto('f-pub'); fechaATexto('f-baja');
    $('#f-obs').value = D.observaciones || '';
    estado('Listo', 'ok');
    registrar('abrir', uso());
  } catch (err) { console.error(err); estado('No se pudieron cargar los recursos de la plantilla.', 'error'); }
})();
