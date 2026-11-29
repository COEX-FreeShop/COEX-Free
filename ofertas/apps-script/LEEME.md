# Envío de videos a Drive + aviso a Adrian

La página genera el video en el navegador. Para guardarlo en una carpeta de Drive
y avisarle por mail a quien sube los contenidos a las pantallas se usa un pequeño
**Google Apps Script** que corre con tu cuenta. Al enviar, se abre una ventanita de
Google que pide **iniciar sesión con una cuenta de Google**, sube el video y se cierra sola.

## 1. Carpeta de Drive
1. Creá (o elegí) la carpeta donde van a quedar los videos y compartila con Adrian.
2. Copiá el **ID**: sólo la parte de la dirección que va después de `/folders/`
   (sin `https://…` y sin `?usp=…`).
   `https://drive.google.com/drive/folders/`**`1AbCdEf...`**`?usp=sharing`

## 2. Crear el script
1. Entrá a <https://script.google.com> → **Nuevo proyecto**.
2. Borrá lo que trae y pegá todo el contenido de [`Codigo.gs`](Codigo.gs).
3. Arriba de todo completá `CARPETA_ID` y `MAIL_DESTINO` (para probar, el tuyo). `CLAVE` puede quedar vacía: alcanza con iniciar sesión con Google.
4. Guardá (💾). En el menú de funciones elegí **probar** (no `doGet`) → **Ejecutar** y aceptá los permisos.
   En el registro tiene que aparecer `Carpeta: …`.

## 3. Publicarlo
1. **Implementar → Nueva implementación** → ⚙️ **Aplicación web**.
2. *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier persona con cuenta de Google**.
3. **Implementar** y copiá la **URL de la aplicación web** (termina en `/exec`).

Si ya tenías una implementación: **Implementar → Gestionar implementaciones → ✏️ →
Versión: Nueva versión → Implementar**. Hay que hacerlo **cada vez que cambiás el código**
(la URL no cambia).

## 4. Conectar la página
En la página de ofertas, abajo → **Configuración del envío a Drive**: pegá la URL y la clave →
**Guardar y probar conexión**. Se abre la ventanita de Google (iniciá sesión si la pide) y tiene que
decir *Conectado ✓*. Si el navegador avisa que bloqueó una ventana emergente, permitila para esa página.

## 5. Sellos con IA (opcional)
El botón **Crear sello con IA** de la página le pide a Claude (la IA de Anthropic) tres propuestas de sticker
para una ocasión (ej. "San Lorenzo Campeón"). La clave de la IA queda guardada sólo en el script:
1. Conseguí una clave de API en <https://platform.claude.com> (empieza con `sk-ant-`).
2. En el Apps Script: ⚙️ **Configuración del proyecto** → **Propiedades del script** → **Agregar propiedad**:
   nombre `ANTHROPIC_API_KEY`, valor: la clave.
3. Pegá el `Codigo.gs` nuevo, ejecutá **probar** una vez (pide un permiso nuevo: *conectarse a un servicio externo*)
   y hacé **Implementar → Gestionar implementaciones → ✏️ → Nueva versión**.

Cada sello que se pide cuesta unos pocos centavos de dólar en la cuenta de la API.

## Notas
- Los videos de 15 s pesan unos 10–15 MB: van adjuntos en el mail y además quedan en la carpeta.
- Mientras se sube, se crea una subcarpeta `_temporal` dentro de la carpeta; se vacía sola.
- El mail de Adrian, la carpeta y la clave quedan sólo en tu script; no se publican en el repositorio.
