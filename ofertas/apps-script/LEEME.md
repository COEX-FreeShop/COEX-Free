# Envío de videos a Drive + aviso a Adrian

La página genera el video en el navegador. Para guardarlo en una carpeta de Drive
y avisarle por mail a quien sube los contenidos a las pantallas, se usa un
pequeño **Google Apps Script** que corre con tu cuenta de Google. Se configura una sola vez.

## 1. Carpeta de Drive
1. Creá (o elegí) la carpeta donde van a quedar los videos.
2. Compartila con Adrian (botón *Compartir*), así puede abrir los videos.
3. Copiá el **ID** de la carpeta: es la parte de la dirección que va después de `/folders/`.
   `https://drive.google.com/drive/folders/`**`1AbCdEf...`**

## 2. Crear el script
1. Entrá a <https://script.google.com> → **Nuevo proyecto**. Ponele de nombre *Ofertas Colonia Express*.
2. Borrá lo que trae y pegá todo el contenido de [`Codigo.gs`](Codigo.gs).
3. Arriba de todo completá:
   - `CARPETA_ID` → el ID del paso 1.
   - `MAIL_DESTINO` → el mail de Adrian (para probar, poné el tuyo).
   - `CLAVE` → una clave inventada (ej. `ofertas-coex-2026`).
4. Guardá (💾). En el menú de funciones elegí **probar** → **Ejecutar** y aceptá los permisos
   (Drive, Gmail y "conectarse a servicios externos").

## 3. Publicarlo
1. **Implementar → Nueva implementación** → tipo **Aplicación web**.
2. *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier persona**.
3. **Implementar** y copiá la **URL de la aplicación web** (termina en `/exec`).

## 4. Conectar la página
En la página de ofertas, abajo a la izquierda → **Configuración del envío a Drive**:
pegá la URL y la clave → **Guardar y probar conexión**. Tiene que decir *Conectado ✓*.

> Para no tener que cargar la URL en cada dispositivo, se puede pegar en `ofertas/config.js`
> (`SCRIPT_URL`). La clave igual se carga una vez por dispositivo.

## Para cambiar el destinatario
Editá `MAIL_DESTINO` en el script y guardá → **Implementar → Gestionar implementaciones →
editar (lápiz) → Versión: nueva versión → Implementar**. La URL no cambia.

## Notas
- Los videos de 15 s pesan unos 10–15 MB: van adjuntos en el mail y además quedan en la carpeta.
- Gmail permite ~100 mails por día desde Apps Script en cuentas personales.
- El mail de Adrian y la carpeta quedan sólo en tu script; no se publican en el repositorio.
