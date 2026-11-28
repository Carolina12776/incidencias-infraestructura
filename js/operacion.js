const formulario = document.querySelector('#form-operacion');
const estado = document.querySelector('#estado');
const resumen = document.querySelector('#resumen');

const CATEGORIAS_PERMITIDAS = ['estructural', 'asentamiento', 'acabados'];
const EXTENSIONES_PERMITIDAS = ['image/jpeg', 'image/png'];
const TAMANO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function leerDatos() {
  const formData = new FormData(formulario);
  const datos = Object.fromEntries(formData);
  const archivo = formData.get('evidencia');
  const tieneArchivo = archivo instanceof File && archivo.name !== '';

  datos.categoria = String(datos.categoria || '').trim();
  datos.fecha_incidencia = String(datos.fecha_incidencia || '').trim();
  datos.elementos_afectados = Number(datos.elementos_afectados);
  datos.descripcion = String(datos.descripcion || '').trim();
  datos.evidencia = tieneArchivo
    ? {
        nombre: archivo.name,
        tipo_mime: archivo.type,
        tamano_kb: Number((archivo.size / 1024).toFixed(2))
      }
    : null;

  Object.defineProperty(datos, '_archivoRaw', {
    value: tieneArchivo ? archivo : null,
    enumerable: false
  });

  return datos;
}

function validar(datos) {
  const errores = {};

  // Regla 1 (Catálogo): Planificación U2.1 (§1.1 y Entregable E4)
  if (!CATEGORIAS_PERMITIDAS.includes(datos.categoria)) {
    errores.categoria = 'Selecciona una categoría válida: estructural, asentamiento o acabados.';
  }

  // Regla 2 (Periodo/Fecha): Planificación U2.1 (Entregable E4) / Límite histórico: Por documentar en Modelado U4
  if (!datos.fecha_incidencia) {
    errores.fecha_incidencia = 'Selecciona la fecha exacta en que se detectó la incidencia.';
  } else {
    const hoy = new Date().toISOString().split('T')[0];
    if (datos.fecha_incidencia > hoy) {
      errores.fecha_incidencia = 'La fecha de la incidencia no puede ser posterior al día de hoy.';
    }
  }

  // Regla 3 (Rango numérico entero): Adaptación plantilla / Por documentar en Modelado U4
  if (
    !Number.isInteger(datos.elementos_afectados) ||
    datos.elementos_afectados < 1 ||
    datos.elementos_afectados > 50
  ) {
    errores.elementos_afectados = 'Escribe un número entero de elementos afectados entre 1 y 50.';
  }

  // Regla 4a (Longitud mínima): Por documentar en Modelado U4
  if (datos.descripcion.length < 20) {
    errores.descripcion = 'Describe el suceso con al menos 20 caracteres para facilitar su diagnóstico.';
  }

  // Regla 4b (Evidencia fotográfica .jpg/.png <= 5 MB): Web U2.1 (Checkpoint 2) y Planificación U3.1 (Riesgo R4)
  if (!datos._archivoRaw) {
    errores.evidencia = 'Adjunta una fotografía de evidencia en formato .jpg o .png.';
  } else if (!EXTENSIONES_PERMITIDAS.includes(datos._archivoRaw.type)) {
    errores.evidencia = 'Formato no válido. Sube únicamente imágenes .jpg o .png.';
  } else if (datos._archivoRaw.size > TAMANO_MAX_BYTES) {
    errores.evidencia = 'La imagen supera el límite de 5 MB. Comprímela antes de continuar.';
  }

  return errores;
}

function mostrarErrores(errores) {
  for (const campo of formulario.elements) {
    if (!campo.name) continue;

    const elementoError = document.querySelector(`#error-${campo.name}`);
    if (!elementoError) {
      console.warn(`Falta el elemento con id="error-${campo.name}" para el campo name="${campo.name}".`);
      continue;
    }

    const mensaje = errores[campo.name] ?? '';
    elementoError.textContent = mensaje;

    if (mensaje) campo.setAttribute('aria-invalid', 'true');
    else campo.removeAttribute('aria-invalid');
  }
}

function limpiarErrorAlCorregir(evento) {
  const campo = evento.target;
  if (!campo.name) return;

  const datos = leerDatos();
  const errores = validar(datos);

  if (!errores[campo.name]) {
    const elementoError = document.querySelector(`#error-${campo.name}`);
    if (elementoError) elementoError.textContent = '';
    campo.removeAttribute('aria-invalid');
  }
}

formulario.addEventListener('input', limpiarErrorAlCorregir);
formulario.addEventListener('change', limpiarErrorAlCorregir);

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();

  const datos = leerDatos();
  const errores = validar(datos);
  mostrarErrores(errores);

  if (Object.keys(errores).length > 0) {
    estado.textContent = 'Revisa los campos marcados; la solicitud no se envió.';
    resumen.hidden = true;
    return;
  }

  estado.textContent = 'Datos válidos. Revisa el resumen preparado:';
  resumen.textContent = JSON.stringify(datos, null, 2);
  resumen.hidden = false;
});
