/**
 * Registro de uso · Tarjetas de ofertas
 * Va pegado en una planilla de Google (Extensiones → Apps Script) y se publica como
 * "Aplicación web" con acceso "Cualquier persona". La página le manda un aviso cortito
 * por cada uso y acá se agrega una fila en la hoja "Registro". La hoja "Resumen" se
 * actualiza sola. No se guardan datos personales (ver LEEME-registro.md).
 * No hay que cambiar nada de este código.
 */

const HOJA_REGISTRO = 'Registro';
const HOJA_RESUMEN = 'Resumen';
const COLUMNAS = ['Fecha y hora', 'Evento', 'Versión', 'Plantilla', 'Tamaño', 'Diseño de marca', 'Dispositivo'];
const EVENTOS = {
  abrir: 'Abrió la página',
  pdf: 'Descargó PDF',
  imprimir: 'Imprimió',
  jpg: 'Descargó imagen JPG',
  video: 'Generó video',
  enviar: 'Envió a pantallas',
  marca_nueva: 'Creó diseño de marca',
  marca_descarga: 'Descargó plantilla de marca',
};
const GENERACIONES = ['pdf', 'imprimir', 'jpg', 'video'];
const PLANTILLAS = { antes: 'Antes / Oferta', destacada: 'Oferta destacada', cantidad: 'Promo por cantidad', generica: 'Genérica', marca: 'Con marca' };

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!EVENTOS[d.evento]) return salida({ ok: false });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const h = hojaRegistro();
      h.appendRow([
        new Date(),
        EVENTOS[d.evento],
        d.demo ? 'Demo' : 'Real',
        PLANTILLAS[d.plantilla] || '',
        String(d.tamano || '').replace('x', ' × '),
        d.marca ? 'Propio' : 'Original',
        String(d.dispositivo || '').replace(/[^a-z0-9]/gi, '').slice(0, 16),
      ]);
      actualizarResumen();
    } finally { lock.releaseLock(); }
    return salida({ ok: true });
  } catch (err) { return salida({ ok: false }); }
}
function doGet() { return salida({ ok: true, servicio: 'registro-tarjetas-de-ofertas' }); }
function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function hojaRegistro() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(HOJA_REGISTRO);
  if (!h) {
    h = ss.insertSheet(HOJA_REGISTRO);
    h.appendRow(COLUMNAS);
    h.getRange(1, 1, 1, COLUMNAS.length).setFontWeight('bold').setBackground('#111113').setFontColor('#ffffff');
    h.setFrozenRows(1); h.setColumnWidth(1, 160); h.setColumnWidth(2, 210);
    h.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');
  }
  return h;
}

// Arma la hoja "Resumen" con totales, uso por día, plantillas y tamaños (real y demo por separado)
function actualizarResumen() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const filas = hojaRegistro().getDataRange().getValues().slice(1);
  let r = ss.getSheetByName(HOJA_RESUMEN);
  if (!r) { r = ss.insertSheet(HOJA_RESUMEN, 0); }
  r.clear();
  const zona = ss.getSpreadsheetTimeZone();
  const salidaFilas = [];
  const titulo = t => { salidaFilas.push([t, '', '', '']); salidaFilas.push(['', 'Real', 'Demo', 'Total']); };
  const vacia = () => salidaFilas.push(['', '', '', '']);
  const contar = filtro => {
    const real = filas.filter(f => f[2] === 'Real' && filtro(f)).length, demo = filas.filter(f => f[2] === 'Demo' && filtro(f)).length;
    return [real, demo, real + demo];
  };
  const esGen = f => GENERACIONES.some(k => EVENTOS[k] === f[1]);

  salidaFilas.push(['Uso de Tarjetas de ofertas', '', '', '']);
  salidaFilas.push(['Actualizado: ' + Utilities.formatDate(new Date(), zona, 'dd/MM/yyyy HH:mm'), '', '', '']);
  vacia();
  titulo('Totales');
  salidaFilas.push(['Carteles y videos generados', ...contar(esGen)]);
  Object.keys(EVENTOS).forEach(k => salidaFilas.push(['   ' + EVENTOS[k], ...contar(f => f[1] === EVENTOS[k])]));
  const disp = v => new Set(filas.filter(f => f[2] === v && f[6]).map(f => f[6])).size;
  salidaFilas.push(['Dispositivos distintos', disp('Real'), disp('Demo'), new Set(filas.filter(f => f[6]).map(f => f[6])).size]);
  vacia();

  titulo('Últimos 14 días (carteles y videos generados)');
  const dia = f => Utilities.formatDate(new Date(f[0]), zona, 'dd/MM/yyyy');
  for (let i = 13; i >= 0; i--) {
    const d = Utilities.formatDate(new Date(Date.now() - i * 86400000), zona, 'dd/MM/yyyy');
    salidaFilas.push([d, ...contar(f => esGen(f) && dia(f) === d)]);
  }
  vacia();

  titulo('Plantillas más usadas (generados)');
  Object.values(PLANTILLAS).map(n => [n, ...contar(f => esGen(f) && f[3] === n)]).sort((a, b) => b[3] - a[3]).forEach(x => salidaFilas.push(x));
  vacia();

  titulo('Tamaños impresos (PDF + impresiones)');
  ['15 × 10', '12 × 10', '10 × 8'].forEach(t => salidaFilas.push([t + ' cm', ...contar(f => (f[1] === EVENTOS.pdf || f[1] === EVENTOS.imprimir) && f[4] === t)]));
  vacia();

  titulo('Diseño usado (generados)');
  ['Original', 'Propio'].forEach(t => salidaFilas.push([t === 'Propio' ? 'Diseño de marca propio' : 'Diseño original', ...contar(f => esGen(f) && f[5] === t)]));

  r.getRange(1, 1, salidaFilas.length, 4).setValues(salidaFilas);
  r.setColumnWidth(1, 330); r.setColumnWidths(2, 3, 80);
  r.getRange('A1').setFontSize(16).setFontWeight('bold');
  r.getRange('A2').setFontColor('#777777');
  salidaFilas.forEach((f, i) => {
    if (f[1] === 'Real') r.getRange(i + 1, 1, 1, 4).setFontWeight('bold').setBackground('#111113').setFontColor('#ffffff');
    if (f[0] && f[1] === '' && i > 2) r.getRange(i + 1, 1).setFontWeight('bold').setFontSize(12);
  });
  r.getRange(1, 2, salidaFilas.length, 3).setHorizontalAlignment('center');
}

// Ejecutá esta función UNA vez desde el editor: crea las hojas y pide los permisos
function configurar() {
  hojaRegistro();
  actualizarResumen();
  Logger.log('Listo: hojas "Registro" y "Resumen" creadas.');
}
