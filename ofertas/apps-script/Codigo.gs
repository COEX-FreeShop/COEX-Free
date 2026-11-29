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
    '});' +
    '</script></body></html>';
}

// Ejecutá esta función una vez desde el editor para dar los permisos (Drive y Gmail)
function probar() {
  Logger.log('Carpeta: ' + DriveApp.getFolderById(CARPETA).getName());
  Logger.log('Mails que quedan hoy: ' + MailApp.getRemainingDailyQuota());
}
