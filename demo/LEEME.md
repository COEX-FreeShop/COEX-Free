# Versión de prueba (demo)

`demo/index.html` es una copia de `ofertas/index.html` con dos líneas agregadas arriba:

```html
<base href="../ofertas/">
<script>window.COEX_DEMO = true;</script>
```

Usa exactamente el mismo código que la versión real, pero en modo prueba:
- todo lo que se genera (vista previa, PDF, JPG y video) sale con la marca de agua "VERSIÓN DE PRUEBA";
- no envía a pantallas (no usa el Apps Script) ni permite crear sellos propios o subir diseños;
- guarda sus datos aparte en el navegador, así no se mezcla con la versión real.

Si se cambia `ofertas/index.html`, hay que volver a copiarlo acá y agregar esas dos líneas.
