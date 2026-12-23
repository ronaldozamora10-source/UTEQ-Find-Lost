# FindU UTEQ

Práctica experimental de la Unidad I de Aplicaciones Web. El prototipo permite publicar hallazgos y pérdidas, filtrar por lugar y fecha, guardar tarjetas, consultar coincidencias y cerrar reportes. La actividad queda en el navegador. Los ocho ejemplos son ficticios.

- [Repositorio del equipo](https://github.com/ronaldozamora10-source/UTEQ-Find-Lost.git)
- [Página publicada](https://ronaldozamora10-source.github.io/UTEQ-Find-Lost/)

## Ejecución

Abre la carpeta en VS Code y ejecuta Live Server sobre `index.html`. También puedes iniciar un servidor local desde la carpeta que contiene el archivo, con `python -m http.server 8000`, y abrir <http://localhost:8000/>. Mantén las carpetas `css`, `js` e `img` en su ubicación. No hace falta instalar paquetes del proyecto.

En Inicio, al final de los reportes, pulsa **Cargar perfiles de ejemplo**. La conexión a Internet solo es necesaria para esta consulta a <https://jsonplaceholder.typicode.com/users>. Se muestran hasta tres perfiles ficticios. FindU no envía reportes ni fotos a ese servidor.

## Pruebas que se pueden repetir

1. Pulsa Tab y Enter para saltar al título. Abre «Reportar objeto» con el teclado. Intenta enviar el formulario vacío. Cierra con Escape.
2. Busca «botella termica», abre el reporte y elige «Lo encontré». Escribe una descripción y guarda. En los detalles debe aparecer una posible coincidencia. Cierra el reporte como resuelto y revisa Resueltos después de recargar.
3. Comprueba el diseño a 320, 768, 1024 y 1366 px. Activa el tema oscuro o la reducción de movimiento desde el sistema operativo o las herramientas de desarrollo.
4. Carga el directorio con red y después con la red desactivada desde DevTools. Restablece la conexión y vuelve a pulsar el botón.
5. En un perfil de incógnito, ejecuta Lighthouse con Mobile y Accessibility. Abre la extensión WAVE en otra sesión limpia y comprueba errores, contraste y alertas por separado. Para comparar las versiones originales, usa los archivos del commit ca88055 en una carpeta y la rama unidad-i en otra.
6. Valida [el HTML](https://validator.w3.org/nu/) y [el CSS](https://jigsaw.w3.org/css-validator/) por carga de archivo cuando estén disponibles los servicios. En local, ejecuta los programas oficiales [Nu Html Checker](https://github.com/validator/validator/releases) y [CSS Validator](https://github.com/w3c/css-validator/releases) con Java y el perfil CSS3. Si usas Windows, la ruta del CSS tendrá el formato file:///C:/carpeta/css/estilos.css.

## Resultados de la revisión local

| Indicador | Antes | Después |
| --- | ---: | ---: |
| Lighthouse móvil, accesibilidad | 96 | 100 |
| WAVE, errores | 2 | 0 |
| WAVE, errores de contraste | 0 | 0 |
| WAVE, alertas | 16 | 0 |
| Nu Html Checker, errores | 1 | 0 |
| W3C CSS Validator, errores | 5 | 0 |

Se usaron Lighthouse 12.8.2 en un contexto privado de Chrome Headless Shell 138, el motor y el panel de WAVE 3.3.4.0 conectados localmente, Nu 26.12.22 y CSS Validator cssval-20261211. Los sitios web de validación del W3C redirigían a su aviso de estado. Los resultados corresponden al inicio con ocho ejemplos. Una auditoría automática no acredita por sí sola todo el nivel AA.
