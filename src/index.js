const fs = require('fs');
const path = require('path');
const { crearMundo, guardarMundo, leerMundo } = require('./mundo');
const { obtenerRutaVerso, escribirVerso, guardarVerso, leerVerso } = require('./verso');
const { obtenerRutaAudio, generarVoz, guardarAudio } = require('./voz');

// Paso 1: cargar las variables de entorno desde el archivo .env en la raíz del proyecto
const RUTA_ENV = path.join(__dirname, '..', '.env');

// Función auxiliar para traducir errores técnicos o de red a mensajes claros en español
function obtenerMensajeError(error) {
  if (!error) {
    return 'Ocurrió un error desconocido al ejecutar el programa.';
  }

  if (error.esValidacion || error.esConfiguracion) {
    return error.message;
  }

  if (error.name === 'TimeoutError' || error.name === 'AbortError') {
    return 'El servicio tardó demasiado en responder.';
  }

  if (error instanceof TypeError) {
    return 'No se pudo conectar. Revisa tu internet o la URL en tu archivo .env.';
  }

  if (error.status === 401 || error.status === 403) {
    return 'La API key no es válida o no tiene permisos. Revisa tu archivo .env.';
  }

  if (error.status === 402 || error.status === 429) {
    if (error.retryAfter) {
      return `Superaste el límite gratuito. Espera ${error.retryAfter} segundos antes de volver a intentar.`;
    }
    return 'Superaste el límite gratuito. Espera un momento (revisa el encabezado retry-after si existe).';
  }

  if (error.status === 404 || error.status === 410) {
    return 'El modelo o la URL no existen. Revisa tu configuración en el archivo .env.';
  }

  if (error.status === 400) {
    const detalle = (error.detalleServicio || '').toLowerCase();
    if (detalle.includes('terms')) {
      return 'El servicio rechazó la petición: debes aceptar primero los términos del modelo de voz en la consola de Groq.';
    }
    return 'El servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres.';
  }

  if (error.status) {
    return `El servicio devolvió un error inesperado (estado ${error.status}). Intenta nuevamente más tarde.`;
  }

  return error.message || 'Ocurrió un problema inesperado durante la ejecución.';
}

// Paso 2: orquestar en orden la creación del mundo, el verso y el audio
async function main() {
  try {
    if (!fs.existsSync(RUTA_ENV)) {
      const errorEnv = new Error(
        'No se encontró el archivo .env. Copia .env.example a .env y configura tus claves antes de ejecutar.'
      );
      errorEnv.esConfiguracion = true;
      throw errorEnv;
    }

    process.loadEnvFile(RUTA_ENV);

    // Extraer los argumentos enviados por consola y ejecutar el Paso 1
    const argumentos = process.argv.slice(2);
    const mundoNuevo = crearMundo(argumentos);
    const rutaMundo = guardarMundo(mundoNuevo);
    console.log(`Paso 1: mundo guardado en data/mundo_${mundoNuevo.id}.json`);

    // Volver a consultar el JSON directamente desde el archivo guardado
    const mundoConsultado = leerMundo(rutaMundo);

    // Ejecutar el Paso 2 reutilizando el verso si ya existe en disco
    const rutaVerso = obtenerRutaVerso(mundoConsultado.id);
    if (fs.existsSync(rutaVerso)) {
      console.log('Paso 2: el verso ya existía, no se llamó al modelo de texto.');
    } else {
      const versoGenerado = await escribirVerso(mundoConsultado);
      guardarVerso(mundoConsultado.id, versoGenerado);
      console.log(`Paso 2: verso guardado en versos/mundo_${mundoConsultado.id}.txt`);
    }

    // Ejecutar el Paso 3 leyendo el verso desde el .txt y reutilizando el audio si ya existe
    const rutaAudio = obtenerRutaAudio(mundoConsultado.id);
    if (fs.existsSync(rutaAudio)) {
      console.log('Paso 3: el audio ya existía, no se llamó al modelo de voz.');
    } else {
      const versoDesdeTxt = leerVerso(rutaVerso);
      const bytesAudio = await generarVoz(versoDesdeTxt);
      guardarAudio(mundoConsultado.id, bytesAudio);
      console.log(`Paso 3: audio guardado en audios/mundo_${mundoConsultado.id}.wav`);
    }

    console.log('Listo. Escucha la carpeta audios/');
  } catch (error) {
    console.error(`Error: ${obtenerMensajeError(error)}`);
    process.exitCode = 1;
  }
}

main();
