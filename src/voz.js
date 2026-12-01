const fs = require('fs');
const path = require('path');

// Paso 1: definir la ruta de la carpeta audios a partir de este módulo
const CARPETA_AUDIOS = path.join(__dirname, '..', 'audios');

// Función auxiliar para construir la ruta del archivo .wav de un mundo
function obtenerRutaAudio(id) {
  return path.join(CARPETA_AUDIOS, `mundo_${id}.wav`);
}

// Paso 2: enviar el verso al servicio de voz y devolver los bytes del archivo WAV
async function generarVoz(verso) {
  const url = (process.env.VOZ_URL || '').trim();
  const apiKey = (process.env.VOZ_API_KEY || '').trim();
  const modelo = (process.env.VOZ_MODELO || '').trim();
  const nombreVoz = (process.env.VOZ_NOMBRE || 'hannah').trim();

  if (url === '' || apiKey === '') {
    const errorConfig = new Error(
      'Faltan variables de voz en el archivo .env (VOZ_URL o VOZ_API_KEY).'
    );
    errorConfig.esConfiguracion = true;
    throw errorConfig;
  }

  // Paso 3: armar el cuerpo según el proveedor configurado (Cloudflare Aura-2 o Groq Orpheus)
  const esCloudflare = url.includes('cloudflare.com');
  let cuerpo;

  if (esCloudflare) {
    cuerpo = {
      text: verso,
      speaker: nombreVoz,
      encoding: 'linear16',
      container: 'wav'
    };
  } else {
    if (modelo === '') {
      const errorModelo = new Error(
        'Falta la variable VOZ_MODELO en el archivo .env para el servicio de voz.'
      );
      errorModelo.esConfiguracion = true;
      throw errorModelo;
    }
    cuerpo = {
      model: modelo,
      input: verso,
      voice: nombreVoz,
      response_format: 'wav'
    };
  }

  // Paso 4: enviar la petición HTTP POST con tiempo máximo de espera de 60 segundos
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(60000)
  });

  // Paso 5: verificar si el servicio respondió con error HTTP
  if (!respuesta.ok) {
    let detalle = '';
    try {
      detalle = await respuesta.text();
    } catch (_e) {
      detalle = '';
    }
    const errorHttp = new Error('Error al consultar el servicio de voz.');
    errorHttp.status = respuesta.status;
    errorHttp.retryAfter = respuesta.headers.get('retry-after');
    errorHttp.detalleServicio = detalle;
    throw errorHttp;
  }

  // Paso 6: convertir la respuesta en un Buffer de bytes (binario directo o base64 en JSON)
  const tipoContenido = (respuesta.headers.get('content-type') || '').toLowerCase();
  let bytes;

  if (tipoContenido.includes('application/json')) {
    const datos = await respuesta.json();
    const textoBase64 =
      (datos && datos.result && datos.result.audio) ||
      (datos && datos.audio) ||
      '';
    if (typeof textoBase64 !== 'string' || textoBase64 === '') {
      throw new Error('La respuesta JSON del servicio de voz no contiene datos de audio.');
    }
    bytes = Buffer.from(textoBase64, 'base64');
  } else {
    bytes = Buffer.from(await respuesta.arrayBuffer());
  }

  // Paso 7: validar que los bytes no estén vacíos y tengan el encabezado RIFF de un archivo WAV
  if (!bytes || bytes.length < 4) {
    throw new Error('El servicio de voz devolvió un archivo de audio vacío.');
  }

  const marcaWav = bytes.toString('ascii', 0, 4);
  if (marcaWav !== 'RIFF') {
    throw new Error(
      'Los datos recibidos no corresponden a un archivo WAV válido (falta la marca RIFF).'
    );
  }

  return bytes;
}

// Paso 8: guardar los bytes binarios tal cual en audios/mundo_<id>.wav (sin pasar 'utf-8')
function guardarAudio(id, bytes) {
  if (!fs.existsSync(CARPETA_AUDIOS)) {
    fs.mkdirSync(CARPETA_AUDIOS, { recursive: true });
  }

  const rutaArchivo = obtenerRutaAudio(id);
  fs.writeFileSync(rutaArchivo, bytes);
  return rutaArchivo;
}

module.exports = {
  obtenerRutaAudio,
  generarVoz,
  guardarAudio
};
