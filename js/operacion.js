const API_URL = "http://localhost:3000/api/reportes";

const formulario = document.querySelector("#form-operacion");
const estado = document.querySelector("#estado");
const resumen = document.querySelector("#resumen");
const botonEnviar = document.querySelector("#btn-enviar");
const selectorEscenario = document.querySelector("#escenario");

const CATEGORIAS_PERMITIDAS = ["estructural", "asentamiento", "acabados"];
const MAX_TAMANO_BYTES = 5 * 1024 * 1024; // 5 MB (5,242,880 bytes)

// 1. Extrae valores y construye el objeto JSON exacto de U4.1
function leerDatos() {
  const formData = new FormData(formulario);
  const archivo = formData.get("evidencia");

  let evidenciaObj = null;
  if (archivo && archivo.size > 0) {
    evidenciaObj = {
      nombre: archivo.name,
      tipo_mime: archivo.type,
      tamano_kb: Number((archivo.size / 1024).toFixed(2)),
      _tamano_bytes: archivo.size // uso interno para validación exacta
    };
  }

  return {
    categoria: (formData.get("categoria") || "").trim(),
    fecha_incidencia: (formData.get("fecha_incidencia") || "").trim(),
    elementos_afectados: Number(formData.get("elementos_afectados")),
    descripcion: (formData.get("descripcion") || "").trim(),
    evidencia: evidenciaObj
  };
}

// 2. Valida reglas de negocio del lado del cliente (mismas reglas de U4.1)
function validar(datos) {
  const errores = {};

  if (!CATEGORIAS_PERMITIDAS.includes(datos.categoria)) {
    errores.categoria = "Selecciona una categoría válida: estructural, asentamiento o acabados.";
  }

  const hoy = new Date().toISOString().split("T")[0];
  if (!datos.fecha_incidencia || datos.fecha_incidencia > hoy) {
    errores.fecha_incidencia = "La fecha de la incidencia no puede ser posterior al día de hoy.";
  }

  if (
    !Number.isInteger(datos.elementos_afectados) ||
    datos.elementos_afectados < 1 ||
    datos.elementos_afectados > 50
  ) {
    errores.elementos_afectados = "Escribe un número entero de elementos afectados entre 1 y 50.";
  }

  if (datos.descripcion.length < 20) {
    errores.descripcion = "Describe el suceso con al menos 20 caracteres.";
  }

  if (!datos.evidencia) {
    errores.evidencia = "Adjunta una fotografía de evidencia en formato .jpg o .png.";
  } else if (!["image/jpeg", "image/png"].includes(datos.evidencia.tipo_mime)) {
    errores.evidencia = "Formato no válido. Sube únicamente imágenes .jpg o .png.";
  } else if (datos.evidencia._tamano_bytes > MAX_TAMANO_BYTES) {
    errores.evidencia = "La imagen supera el límite de 5 MB permitido.";
  }

  return errores;
}

// 3. Muestra errores en el DOM
function mostrarErrores(errores) {
  const campos = ["categoria", "fecha_incidencia", "elementos_afectados", "descripcion", "evidencia"];

  campos.forEach((campo) => {
    const input = document.querySelector(`#${campo}`);
    const contenedorError = document.querySelector(`#error-${campo}`);

    if (errores[campo]) {
      contenedorError.textContent = errores[campo];
      input.setAttribute("aria-invalid", "true");
    } else {
      contenedorError.textContent = "";
      input.removeAttribute("aria-invalid");
    }
  });
}

// 4. Limpieza dinámica al corregir campos
function limpiarErrorAlCorregir() {
  const erroresActuales = validar(leerDatos());
  const campos = ["categoria", "fecha_incidencia", "elementos_afectados", "descripcion", "evidencia"];

  campos.forEach((campo) => {
    const input = document.querySelector(`#${campo}`);
    const contenedorError = document.querySelector(`#error-${campo}`);
    if (!erroresActuales[campo] && contenedorError.textContent !== "") {
      contenedorError.textContent = "";
      input.removeAttribute("aria-invalid");
    }
  });
}

// 5. Petición HTTP asíncrona con fetch() (Nuevo en U4.2)
async function enviarOperacion(datos) {
  // Preparar cuerpo limpio sin propiedades auxiliares internas
  const payload = {
    categoria: datos.categoria,
    fecha_incidencia: datos.fecha_incidencia,
    elementos_afectados: datos.elementos_afectados,
    descripcion: datos.descripcion,
    evidencia: {
      nombre: datos.evidencia.nombre,
      tipo_mime: datos.evidencia.tipo_mime,
      tamano_kb: datos.evidencia.tamano_kb
    }
  };

  botonEnviar.disabled = true;
  botonEnviar.textContent = "Enviando...";
  estado.textContent = "Enviando solicitud al servidor...";
  resumen.hidden = true;

  try {
    const respuesta = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Escenario": selectorEscenario ? selectorEscenario.value : "201"
      },
      body: JSON.stringify(payload)
    });

    // Leer el cuerpo una sola vez
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      // Respuestas 400 o 409: se conservan los datos en el formulario
      const mensajeServidor = resultado.mensaje || resultado.error || "La solicitud fue rechazada.";
      estado.textContent = `Error HTTP ${respuesta.status}: ${mensajeServidor}`;
      return;
    }

    // Éxito (201 Created)
    const folio = resultado.folio || resultado.id || "INC-2026-001";
    estado.textContent = `Éxito (${respuesta.status}): ${resultado.mensaje || "Incidencia registrada."} Folio: ${folio}`;
    resumen.textContent = JSON.stringify(resultado, null, 2);
    resumen.hidden = false;

    // Limpiar formulario únicamente tras confirmar éxito
    formulario.reset();
  } catch (error) {
    // Falla de red o servidor detenido (no hay respuesta HTTP)
    estado.textContent = "Error de conexión: no se recibió respuesta del servidor. Verifica que Node.js esté activo.";
  } finally {
    botonEnviar.disabled = false;
    botonEnviar.textContent = "Enviar reporte";
  }
}

// Registro único de eventos
formulario.addEventListener("input", limpiarErrorAlCorregir);
formulario.addEventListener("change", limpiarErrorAlCorregir);

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = leerDatos();
  const errores = validar(datos);
  mostrarErrores(errores);

  if (Object.keys(errores).length > 0) {
    estado.textContent = "Revisa los campos marcados; la solicitud no se envió.";
    resumen.hidden = true;
    return;
  }

  await enviarOperacion(datos);
});
