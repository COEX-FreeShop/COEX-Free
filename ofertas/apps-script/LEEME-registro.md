# Registro de uso (analytics)

Cada vez que alguien usa el generador, la página agrega una fila en una planilla de Google:
fecha y hora, qué hizo (abrió la página, PDF, impresión, JPG, video, envío a pantallas,
diseño de marca), plantilla, tamaño, si fue la versión real o la demo, si usó un diseño de
marca propio y un código anónimo por dispositivo. **No se guardan datos personales** ni el
contenido de los carteles. La hoja **Resumen** se actualiza sola con cada uso.

## Instalación (una sola vez)
1. Crear una planilla nueva en <https://sheets.new> y ponerle nombre (ej. "Registro de uso · Tarjetas de ofertas").
2. **Extensiones → Apps Script**. Borrar lo que trae y pegar todo [`Registro.gs`](Registro.gs). Guardar (Ctrl+S).
   No hay que cambiar nada del código.
3. Arriba, en el menú de funciones, elegir **configurar** → **Ejecutar** → aceptar los permisos
   (si dice "Google no verificó esta app": Configuración avanzada → Ir a…). Crea las hojas *Registro* y *Resumen*.
4. **Implementar → Nueva implementación** → ⚙️ **Aplicación web**.
   *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier persona** (sin cuenta de Google:
   así la página puede avisar sin pedir inicio de sesión).
5. **Implementar** y copiar la **URL de la aplicación web** (termina en `/exec`).
6. Esa URL va en `ofertas/config.js`, en `REGISTRO_URL`.

Si después se cambia el código: Implementar → Gestionar implementaciones → ✏️ → Nueva versión.
