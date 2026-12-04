# incidencias-infraestructura
Plataforma web para la gestión, asignación y cierre de incidencias estructurales, de asentamientos y acabados.

## U4.1 — Interacción y validación del lado del cliente

- **Operación implementada:** Registro de incidencia de infraestructura (`POST /reportes`) para el actor **Cliente Reportante**.
- **Pasos para abrir la pantalla:**
  1. Clonar el repositorio y cambiar a la rama `feat/u4-1-validacion-reporte`.
  2. Abrir `operacion.html` en Google Chrome o Firefox (directamente o mediante Live Server en VS Code).
  3. Llenar el formulario y pulsar **Revisar solicitud** para comprobar las validaciones o ver el resumen JSON preparado.
- **Estado del servidor:** **C** (Todavía no existe servidor; Node.js + Express y PostgreSQL se integrarán en fases posteriores).

## Actividad Web U4.2 — Integración del cliente con un servicio HTTP

### Operación y contrato
- **Operación:** Registro de nueva incidencia de infraestructura (Constructora URBAN DESIGN)
- **Método y ruta:** `POST /api/reportes`
- **URL local:** `http://localhost:3000/api/reportes`
- **Archivos principales:** `public/operacion.html`, `public/css/estilos.css`, `public/js/operacion.js` y `server.js`

### Pasos para ejecutar y probar
1. Instalar dependencias (si aplica):
   ```bash
   npm install
   ```
2. Iniciar el servidor local de práctica:
   ```bash
   node server.js
   ```
3. Abrir en el navegador: `http://localhost:3000/operacion.html` con las herramientas de desarrollador (**DevTools -> Red / Network**) abiertas.
4. Llenar el formulario con datos válidos (categoría permitida, fecha no futura, elementos entre 1 y 50, descripción ≥ 20 caracteres e imagen `.jpg`/`.png` ≤ 5 MB) y probar los 4 escenarios:
   - **201 Created:** Seleccionar escenario `201` y enviar; verifica respuesta exitosa, folio asignado y limpieza del formulario.
   - **400 Bad Request:** Seleccionar escenario `400` y enviar; verifica mensaje de error del servidor y conservación de datos.
   - **409 Conflict:** Seleccionar escenario `409` y enviar; verifica mensaje de conflicto y conservación de datos.
   - **Sin respuesta:** Detener el servidor en la terminal (`Ctrl + C`) y enviar; verifica captura de error de red en `catch` y rehabilitación del botón.
