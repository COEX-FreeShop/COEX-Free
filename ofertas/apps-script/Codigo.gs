/**
 * Tarjetas de ofertas · Colonia Express
 * Recibe el video generado en la página, lo guarda en una carpeta de Drive
 * y le avisa por mail a la persona que sube los contenidos a las pantallas.
 *
 * Implementar como "Aplicación web":
 *   Ejecutar como: Yo
 *   Quién tiene acceso: Cualquier persona con cuenta de Google
 * (ver LEEME.md)
 */

// ID de la carpeta de Drive: SOLO lo que va después de /folders/ (sin https:// ni ?usp=...)
const CARPETA_ID = 'PEGAR_ACA_EL_ID_DE_LA_CARPETA';
// Mail de quien sube los contenidos a las pantallas (se pueden poner varios separados por coma)
const MAIL_DESTINO = 'adrian@ejemplo.com';
// Clave opcional. Vacía ('') = no se pide: alcanza con iniciar sesión con una cuenta de Google
const CLAVE = '';

// Páginas que pueden mandar videos
const ORIGENES = ['https://coex-freeshop.github.io', 'http://localhost:8765'];
// Gmail no deja adjuntar más de 25 MB; por encima de este tamaño se manda sólo el enlace
const ADJUNTAR_HASTA_MB = 18;

// Si están cargadas en Configuración del proyecto → Propiedades del script, se usan esas
// (así al pegar una versión nueva del código no hay que volver a escribir la carpeta y el mail)
const PROPS = PropertiesService.getScriptProperties();
const CARPETA = PROPS.getProperty('CARPETA_ID') || CARPETA_ID;
const MAILS = PROPS.getProperty('MAIL_DESTINO') || MAIL_DESTINO;

// ---------------------------------------------------------------------------

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.accion === 'puente') {
    return HtmlService.createHtmlOutput(htmlPuente())
      .setTitle('Enviando a Drive · Colonia Express')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true, servicio: 'ofertas-colonia-express' }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------- funciones que llama la ventanita (google.script.run) ----------
function ping(clave) {
  revisarClave(clave);
  return { ok: true, carpeta: DriveApp.getFolderById(CARPETA).getName(), usuario: Session.getActiveUser().getEmail() };
}

// El video llega en partes (base64) para no superar los límites de Apps Script
function iniciar(clave) {
  revisarClave(clave);
  return Utilities.getUuid();
}
function parte(clave, id, i, datos) {
  revisarClave(clave);
  carpetaTemporal().createFile(id + '_' + ('000' + i).slice(-4) + '.part', datos, MimeType.PLAIN_TEXT);
  return true;
}
function terminar(clave, id, meta) {
  revisarClave(clave);
  const tmp = carpetaTemporal();
  const partes = [];
  const it = tmp.searchFiles('title contains "' + id + '_"');
  while (it.hasNext()) partes.push(it.next());
  partes.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
  if (!partes.length) throw new Error('No llegó el video');
  const b64 = partes.map(function (f) { return f.getBlob().getDataAsString(); }).join('');
  partes.forEach(function (f) { f.setTrashed(true); });

  const carpeta = DriveApp.getFolderById(CARPETA);
  const nombre = String(meta.nombre || 'oferta.mp4').replace(/[\\/:*?"<>|]/g, '-');
  const video = Utilities.newBlob(Utilities.base64Decode(b64), meta.mime || 'video/mp4', nombre);
  const archivo = carpeta.createFile(video);
  const pub = meta.publicacion || '-', baja = meta.baja || '-';
  const obs = String(meta.observaciones || '').trim();
  archivo.setDescription((meta.titulo || '') + '\n' + (meta.detalle || '') + '\nPublicar: ' + pub + ' · Dar de baja: ' + baja +
    (obs ? '\nObservaciones: ' + obs : ''));

  const mb = video.getBytes().length / 1048576;
  const adjuntos = mb <= ADJUNTAR_HASTA_MB ? [video] : [];
  const inline = {};
  let img = '';
  if (meta.miniatura) {
    inline.vista = Utilities.newBlob(Utilities.base64Decode(meta.miniatura), 'image/jpeg', 'vista.jpg');
    img = '<p><img src="cid:vista" width="560" style="border-radius:6px;max-width:100%"></p>';
  }
  const titulo = meta.titulo || nombre;
  MailApp.sendEmail({
    to: MAILS,
    subject: 'Nuevo video de oferta para pantallas: ' + titulo + ' (del ' + pub + ' al ' + baja + ')',
    htmlBody:
      '<div style="font-family:Arial,sans-serif;color:#1d2b3d">' +
      '<p>Hola, hay un video nuevo para subir a las pantallas.</p>' +
      '<table style="border-collapse:collapse;margin:10px 0"><tr>' +
      '<td style="background:#e8f0fa;border-left:4px solid #0158A1;padding:10px 16px"><span style="color:#5d6b7e;font-size:12px">FECHA DE PUBLICACIÓN</span><br>' +
      '<b style="font-size:20px;color:#0158A1">' + escapar(pub) + '</b></td><td style="width:10px"></td>' +
      '<td style="background:#fbeaea;border-left:4px solid #C53030;padding:10px 16px"><span style="color:#5d6b7e;font-size:12px">FECHA DE BAJA</span><br>' +
      '<b style="font-size:20px;color:#C53030">' + escapar(baja) + '</b></td></tr></table>' +
      (obs ? '<div style="background:#fff8db;border-left:4px solid #e0a800;padding:10px 16px;margin:10px 0">' +
        '<span style="color:#5d6b7e;font-size:12px">OBSERVACIONES</span><br><b>' + escapar(obs).replace(/\n/g, '<br>') + '</b></div>' : '') +
      '<p><b>' + escapar(titulo) + '</b><br>' + escapar(meta.detalle || '') + '</p>' + img +
      '<p>Video 16:9 · 15 segundos · ' + mb.toFixed(1) + ' MB' + (adjuntos.length ? ' (va adjunto)' : '') + '</p>' +
      '<p><a href="' + archivo.getUrl() + '">Abrir el video en Drive</a> · ' +
      '<a href="' + carpeta.getUrl() + '">Carpeta de videos</a></p>' +
      '<p style="color:#5d6b7e;font-size:12px">Enviado por ' + escapar(Session.getActiveUser().getEmail() || 'la página de ofertas') +
      ' desde Tarjetas de ofertas · Colonia Express</p></div>',
    attachments: adjuntos,
    inlineImages: inline,
    name: 'Ofertas Colonia Express',
  });
  return { ok: true, url: archivo.getUrl() };
}

// ---------- diseño de sellos de ocasión con IA (Gemini, plan gratuito de Google) ----------
// La clave NO va en el código: se guarda en Configuración del proyecto → Propiedades del script,
// con el nombre GEMINI_API_KEY (se saca gratis en https://aistudio.google.com/apikey, ver LEEME.md).
// Si Google retira este modelo, el script busca solo otro modelo "flash" disponible.
const MODELO_IA = 'gemini-2.5-flash';
const ICONOS = ['acebo', 'flor', 'corbata', 'globos', 'sol', 'estrellas', 'emoji'];
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/';

function disenarSello(clave, descripcion) {
  revisarClave(clave);
  descripcion = String(descripcion || '').trim().slice(0, 300);
  if (!descripcion) throw new Error('Escribí para qué ocasión es el sello.');
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('Falta la clave de Gemini en el Apps Script (propiedad GEMINI_API_KEY).');

  const propuesta = {
    type: 'OBJECT',
    required: ['nombre', 'l1', 'l2', 'c1', 'c2', 'acc', 'icono', 'emoji', 'estilo'],
    properties: {
      nombre: { type: 'STRING', description: 'Nombre corto para la lista, ej. "San Lorenzo Campeón"' },
      l1: { type: 'STRING', description: 'Línea chica de arriba, 0 a 16 caracteres (puede ir vacía)' },
      l2: { type: 'STRING', description: 'Línea grande, 3 a 12 caracteres' },
      c1: { type: 'STRING', description: 'Color principal, hex #RRGGBB' },
      c2: { type: 'STRING', description: 'Color principal más oscuro (degradé), hex #RRGGBB' },
      acc: { type: 'STRING', description: 'Color de acento claro para la línea chica, hex #RRGGBB' },
      icono: { type: 'STRING', enum: ICONOS },
      emoji: { type: 'STRING', description: 'Un solo emoji si icono es "emoji"; si no, vacío' },
      estilo: { type: 'STRING', enum: ['1', '2', '3'], description: '1 troquelado, 2 cinta, 3 estallido' },
    },
  };
  const cuerpo = {
    systemInstruction: { parts: [{ text:
      'Diseñás stickers de ocasión especial para carteles de ofertas del Free Shop de Colonia Express (Uruguay/Argentina). ' +
      'El sticker es un círculo, cinta o estrella con borde blanco, pegado sobre el cartel: una línea chica arriba (en mayúsculas, ' +
      'color de acento) y una línea grande en blanco, cursiva y muy gruesa, sobre un degradé de c1 a c2. ' +
      'Reglas: textos en español rioplatense, cortos y festivos; el blanco tiene que leerse bien sobre c1 y c2 (colores saturados u oscuros); ' +
      'si la ocasión tiene colores propios (un club, una bandera) usalos; acc claro y que contraste con c2. ' +
      'Ícono: elegí uno de la lista si encaja; si no, usá "emoji" con un emoji que la represente. ' +
      'No uses escudos, logos ni marcas registradas: sólo colores y palabras.' }] },
    contents: [{ role: 'user', parts: [{ text: 'Ocasión: ' + descripcion + '\nDame exactamente 3 propuestas distintas entre sí (textos, colores o estilo).' }] }],
    generationConfig: {
      temperature: 1,
      responseMimeType: 'application/json',
      responseSchema: { type: 'OBJECT', required: ['propuestas'], properties: { propuestas: { type: 'ARRAY', items: propuesta } } },
    },
  };
  // Si un modelo no existe (404) o está al límite gratis (429), prueba con los otros modelos "flash" disponibles
  let r = pedirGemini(MODELO_IA, cuerpo, key), probados = [MODELO_IA];
  if (r.getResponseCode() === 404 || r.getResponseCode() === 429) {
    const otros = modelosFlash(key).filter(function (m) { return probados.indexOf(m) < 0; }).slice(0, 4);
    for (let i = 0; i < otros.length && (r.getResponseCode() === 404 || r.getResponseCode() === 429); i++) {
      r = pedirGemini(otros[i], cuerpo, key); probados.push(otros[i]);
    }
  }
  const j = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() === 429) throw new Error('Gemini dice que se llegó al límite gratis (probé ' + probados.join(', ') + '). ' +
    'Si recién hiciste varios pedidos, esperá un minuto. Detalle de Google: ' + String((j.error && j.error.message) || '').slice(0, 300));
  if (r.getResponseCode() !== 200) throw new Error('Gemini respondió con error: ' + ((j.error && j.error.message) || r.getResponseCode()));
  const cand = (j.candidates || [])[0];
  if (!cand || !cand.content) throw new Error('Gemini no quiso diseñar ese sello. Probá describirlo de otra forma.');
  const texto = (cand.content.parts || []).map(function (p) { return p.text || ''; }).join('');
  const datos = JSON.parse(texto);
  const hex = function (c, def) { return /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : def; };
  const propuestas = (datos.propuestas || []).slice(0, 3).map(function (p) {
    const e = parseInt(p.estilo, 10);
    return {
      nombre: String(p.nombre || descripcion).slice(0, 40), l1: String(p.l1 || '').slice(0, 20), l2: String(p.l2 || '').slice(0, 16),
      c1: hex(p.c1, '#2E6AC0'), c2: hex(p.c2, '#123A80'), acc: hex(p.acc, '#FFD86B'),
      icono: ICONOS.indexOf(p.icono) >= 0 ? p.icono : 'estrellas', emoji: String(p.emoji || '').slice(0, 8),
      estilo: [1, 2, 3].indexOf(e) >= 0 ? e : 1,
    };
  });
  if (!propuestas.length) throw new Error('Gemini no devolvió propuestas.');
  return { ok: true, propuestas: propuestas };
}
function pedirGemini(modelo, cuerpo, key) {
  return UrlFetchApp.fetch(GEMINI + 'models/' + modelo + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-goog-api-key': key }, payload: JSON.stringify(cuerpo),
  });
}
function buscarModeloFlash(key) { return modelosFlash(key)[0] || null; }
function modelosFlash(key) {
  const r = UrlFetchApp.fetch(GEMINI + 'models?pageSize=200', { headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const ms = (JSON.parse(r.getContentText()).models || []).filter(function (m) {
    return /flash/.test(m.name) && !/image|tts|audio|live|exp|embed/.test(m.name) &&
      (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0;
  }).map(function (m) { return m.name.replace(/^models\//, ''); });
  // primero los "flash" comunes (más nuevos primero), después los "lite"
  const peso = function (m) { return (/lite/.test(m) ? 2 : 0) + (/preview/.test(m) ? 1 : 0); };
  return ms.sort(function (a, b) { return peso(a) - peso(b) || (a < b ? 1 : -1); });
}

// ---------- auxiliares ----------
function revisarClave(clave) {
  if (CLAVE && clave !== CLAVE) throw new Error('Clave incorrecta');
}
function carpetaTemporal() {
  const c = DriveApp.getFolderById(CARPETA);
  const it = c.getFoldersByName('_temporal');
  return it.hasNext() ? it.next() : c.createFolder('_temporal');
}
function escapar(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}

// Ventanita que hace de puente entre la página de ofertas y Google
function htmlPuente() {
  return '<!DOCTYPE html><html><head><base target="_top"><style>' +
    'body{font-family:Arial,sans-serif;background:#0158A1;color:#fff;display:grid;place-items:center;min-height:90vh;margin:0;text-align:center}' +
    'h1{font-size:18px;margin:0 0 8px}p{font-size:14px;opacity:.9;margin:4px 0}.barra{width:260px;height:8px;background:rgba(255,255,255,.25);border-radius:4px;margin:14px auto 0;overflow:hidden}' +
    '.barra i{display:block;height:100%;width:0;background:#fff;transition:width .2s}</style></head><body><div>' +
    '<h1>Colonia Express · Envío a Drive</h1><p id="msg">Conectando con la página de ofertas…</p><div class="barra"><i id="b"></i></div></div>' +
    '<script>' +
    'var ORIGENES=' + JSON.stringify(ORIGENES) + ';' +
    'var op=null;try{op=window.top.opener;}catch(e){}' +
    'function msg(t){document.getElementById("msg").textContent=t;}' +
    'function barra(p){document.getElementById("b").style.width=Math.round(p*100)+"%";}' +
    'function run(fn,args){return new Promise(function(ok,mal){var r=google.script.run.withSuccessHandler(ok).withFailureHandler(mal);r[fn].apply(r,args);});}' +
    'function cerrar(){setTimeout(function(){try{window.top.close();}catch(e){}},1500);}' +
    'if(!op){msg("Esta ventana se abre sola desde la página de ofertas. Podés cerrarla.");}' +
    'else{op.postMessage({tipo:"puente-listo"},"*");}' +
    'window.addEventListener("message",function(ev){' +
    ' if(ORIGENES.indexOf(ev.origin)<0)return; var d=ev.data||{}; var resp=function(o){o.tipo="resultado";o.pedido=d.pedido;ev.source.postMessage(o,ev.origin);};' +
    ' if(d.tipo==="ping"){msg("Probando conexión…");run("ping",[d.clave]).then(function(r){barra(1);msg("Conectado ✓");resp(r);cerrar();}).catch(function(e){msg("Error: "+e.message);resp({ok:false,error:e.message});});}' +
    ' if(d.tipo==="video"){(async function(){try{' +
    '   msg("Subiendo el video a Drive…");var id=await run("iniciar",[d.clave]);' +
    '   for(var i=0;i<d.partes.length;i++){await run("parte",[d.clave,id,i,d.partes[i]]);barra((i+1)/(d.partes.length+1));}' +
    '   msg("Guardando y avisando por mail…");var r=await run("terminar",[d.clave,id,d.meta]);barra(1);msg("Listo ✓ Ya podés cerrar esta ventana.");resp(r);cerrar();' +
    ' }catch(e){msg("Error: "+e.message);resp({ok:false,error:e.message});}})();}' +
    ' if(d.tipo==="sello"){msg("Diseñando el sello con IA…");barra(0.3);run("disenarSello",[d.clave,d.descripcion]).then(function(r){barra(1);msg("Listo ✓");resp(r);cerrar();}).catch(function(e){msg("Error: "+e.message);resp({ok:false,error:e.message});});}' +
    '});' +
    '</script></body></html>';
}

// Ejecutá esta función una vez desde el editor para dar los permisos (Drive y Gmail)
function probar() {
  Logger.log('Carpeta: ' + DriveApp.getFolderById(CARPETA).getName());
  Logger.log('Mails que quedan hoy: ' + MailApp.getRemainingDailyQuota());
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  Logger.log('Clave de Gemini cargada: ' + (key ? 'sí' : 'NO'));
  if (key) Logger.log('Modelo de respaldo disponible: ' + buscarModeloFlash(key)); // también pide el permiso para conectarse a Gemini
}
