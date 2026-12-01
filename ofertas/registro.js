// Registro de uso (analytics simple y anónimo): cada uso se agrega como fila en una planilla de Google.
// Si CONFIG.REGISTRO_URL está vacío no se envía nada. No se mandan datos personales ni el contenido de los carteles.
import { CONFIG } from './config.js';

function dispositivo() {
  try {
    let id = localStorage.getItem('coex-dispositivo');
    if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); localStorage.setItem('coex-dispositivo', id); }
    return id;
  } catch (_) { return ''; }
}

export function registrar(evento, datos = {}) {
  const url = CONFIG.REGISTRO_URL;
  if (!url) return;
  const cuerpo = JSON.stringify({ evento, dispositivo: dispositivo(), ...datos });
  try {
    // text/plain + no-cors: el navegador lo manda sin pedir permiso previo y no espera respuesta
    fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: cuerpo }).catch(() => { });
  } catch (_) { }
}
