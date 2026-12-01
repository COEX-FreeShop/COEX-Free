// =====================================================================
//  CONFIGURACIÓN
//  SCRIPT_URL: la dirección de la "Aplicación web" de Google Apps Script
//  (ver apps-script/LEEME.md). Es la que guarda el video en la carpeta de
//  Drive y le avisa por mail a Adrian. El mail de Adrian y la carpeta NO
//  se escriben acá (este repositorio es público): se configuran dentro del
//  Apps Script.
//  Si queda vacío, cada dispositivo puede cargarla desde "Configuración".
// =====================================================================
//  REGISTRO_URL: la "Aplicación web" del registro de uso (apps-script/Registro.gs,
//  ver apps-script/LEEME-registro.md). Vacío = no se registra nada.
// =====================================================================
export const CONFIG = {
  REGISTRO_URL: 'https://script.google.com/macros/s/AKfycbxIyq4W2pqTZw1Du_dxqf9tcUxmLmjhA1PpKYnLpZcbX8VqhekB-ny5fB5zEVeHA3jsZw/exec',
  SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbyqro_uRLvEkUeAxLKRLWKYDQaAJwHpEQ25xeE5LPevx8EKF_Q_xATu41Vzqb5e5vIS/exec',
};
