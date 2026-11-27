/**
 * Tarjetas de ofertas · Colonia Express
 * Recibe el video generado en la página, lo guarda en una carpeta de Drive
 * y le avisa por mail a la persona que sube los contenidos a las pantallas.
 *
 * Configuración: completá las 3 constantes de abajo, guardá e implementá
 * como "Aplicación web" (ver LEEME.md).
 */

// ID de la carpeta de Drive: es lo que aparece en la dirección de la carpeta después de /folders/
const CARPETA_ID = 'PEGAR_ACA_EL_ID_DE_LA_CARPETA';
// Mail de quien sube los contenidos a las pantallas (se pueden poner varios separados por coma)
const MAIL_DESTINO = 'adrian@ejemplo.com';
// Clave que hay que cargar en la página para poder enviar (inventala; evita que cualquiera use el script)
const CLAVE = 'cambiar-esta-clave';

// Gmail no deja adjuntar más de 25 MB; por encima de este tamaño se manda sólo el enlace
const ADJUNTAR_HASTA_MB = 18;

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.accion === 'ping') {
      if (p.clave !== CLAVE) return json({ ok: false, error: 'Clave incorrecta' });
      return json({ ok: true, carpeta: DriveApp.getFolderById(CARPETA_ID).getName() });
    }
    if (p.accion === 'imagen') return json(traerImagen(p.url));
    return json({ ok: true, servicio: 'ofertas-colonia-express' });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.clave !== CLAVE) return json({ ok: false, error: 'Clave incorrecta' });
    if (b.accion !== 'video') return json({ ok: false, error: 'Acción desconocida' });

    const carpeta = DriveApp.getFolderById(CARPETA_ID);
    const nombre = String(b.nombre || 'oferta.mp4').replace(/[\\/:*?"<>|]/g, '-');
    const video = Utilities.newBlob(Utilities.base64Decode(b.datos), b.mime || 'video/mp4', nombre);
    const archivo = carpeta.createFile(video);
    archivo.setDescription((b.titulo || '') + '\n' + (b.detalle || ''));

    const mb = video.getBytes().length / 1048576;
    const adjuntos = mb <= ADJUNTAR_HASTA_MB ? [video] : [];
    const inline = {};
    let img = '';
    if (b.miniatura) {
      inline.vista = Utilities.newBlob(Utilities.base64Decode(b.miniatura), 'image/jpeg', 'vista.jpg');
      img = '<p><img src="cid:vista" width="560" style="border-radius:6px;max-width:100%"></p>';
    }
    const titulo = b.titulo || nombre;
    MailApp.sendEmail({
      to: MAIL_DESTINO,
      subject: 'Nuevo video de oferta para pantallas: ' + titulo,
      htmlBody:
        '<div style="font-family:Arial,sans-serif;color:#1d2b3d">' +
        '<p>Hola, hay un video nuevo para subir a las pantallas.</p>' +
        '<p><b>' + escapar(titulo) + '</b><br>' + escapar(b.detalle || '') + '</p>' + img +
        '<p>Video 16:9 · 15 segundos · ' + mb.toFixed(1) + ' MB' + (adjuntos.length ? ' (va adjunto)' : '') + '</p>' +
        '<p><a href="' + archivo.getUrl() + '">Abrir el video en Drive</a> · ' +
        '<a href="' + carpeta.getUrl() + '">Carpeta de videos</a></p>' +
        '<p style="color:#5d6b7e;font-size:12px">Enviado desde Tarjetas de ofertas · Colonia Express</p></div>',
      attachments: adjuntos,
      inlineImages: inline,
      name: 'Ofertas Colonia Express',
    });
    return json({ ok: true, url: archivo.getUrl(), id: archivo.getId() });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}

// Trae una imagen de otra página (la página no puede hacerlo sola por las restricciones del navegador)
function traerImagen(url) {
  if (!/^https?:\/\//i.test(url || '')) return { ok: false, error: 'Dirección inválida' };
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (r.getResponseCode() >= 400) return { ok: false, error: 'La página respondió ' + r.getResponseCode() };
  const blob = r.getBlob();
  const mime = blob.getContentType() || '';
  if (!/^image\//.test(mime)) return { ok: false, error: 'Esa dirección no es una imagen (copiá la dirección de la imagen, no de la página).' };
  if (blob.getBytes().length > 15 * 1048576) return { ok: false, error: 'La imagen es demasiado grande' };
  return { ok: true, mime: mime, data: Utilities.base64Encode(blob.getBytes()) };
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function escapar(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}

// Ejecutá esta función una vez desde el editor para dar los permisos (Drive, Gmail, conexiones externas)
function probar() {
  Logger.log('Carpeta: ' + DriveApp.getFolderById(CARPETA_ID).getName());
  Logger.log('Mails que quedan hoy: ' + MailApp.getRemainingDailyQuota());
}
