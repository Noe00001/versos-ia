const fs = require('fs');
const path = require('path');

// Paso 1: definir la ruta de la carpeta versos a partir de este módulo
const CARPETA_VERSOS = path.join(__dirname, '..', 'versos');

// Función auxiliar para construir la ruta del archivo .txt de un mundo
function obtenerRutaVerso(id) {
  return path.join(CARPETA_VERSOS, `mundo_${id}.txt`);
}

// Paso 2: consultar al modelo de lenguaje enviando el objeto JSON del mundo
async function escribirVerso(mundo) {
  const url = (process.env.TEXTO_URL || '').trim();
  const apiKey = (process.env.TEXTO_API_KEY || '').trim();
  const modelo = (process.env.TEXTO_MODELO || '').trim();
  const idioma = (process.env.VERSO_IDIOMA || 'English').trim();

  if (url === '' || modelo === '' || apiKey === '') {
    const errorConfig = new Error(
      'Faltan variables de texto en el archivo .env (TEXTO_URL, TEXTO_MODELO o TEXTO_API_KEY).'
    );
    errorConfig.esConfiguracion = true;
    throw errorConfig;
  }

  // Paso 3: construir el mensaje de sistema con todas las reglas literarias y de formato
  const mensajeSistema = `Eres un poeta experto en narrativa para videojuegos.
Recibirás un objeto JSON con una situación, un mundo imaginario y 3 sentimientos.
Responde cumpliendo estrictamente estas reglas:
- Escribe un único verso literario de 2 a 4 líneas (poesía pura, no una explicación ni un cuento).
- Escribe todo el verso en el idioma: ${idioma}.
- La longitud total debe ser de máximo 180 caracteres contando espacios y saltos de línea.
- Evoca la situación y el mundo usando imágenes sensoriales y metáforas.
- Expresa los 3 sentimientos sugiriéndolos con imágenes poéticas en lugar de enumerarlos como una lista.
- Entrega únicamente el verso limpio: sin título, sin markdown, sin asteriscos, sin comillas, sin corchetes, sin emojis y sin notas aclaratorias, porque un modelo de voz leerá exactamente lo que escribas.`;

  const cuerpo = {
    model: modelo,
    messages: [
      { role: 'system', content: mensajeSistema },
      { role: 'user', content: JSON.stringify(mundo) }
    ]
  };

  // Paso 4: enviar la petición HTTP POST con límite de espera de 30 segundos
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30000)
  });

  // Paso 5: verificar que el servidor haya respondido con éxito
  if (!respuesta.ok) {
    let detalle = '';
    try {
      detalle = await respuesta.text();
    } catch (_e) {
      detalle = '';
    }
    const errorHttp = new Error('Error al consultar el servicio de texto.');
    errorHttp.status = respuesta.status;
    errorHttp.retryAfter = respuesta.headers.get('retry-after');
    errorHttp.detalleServicio = detalle;
    throw errorHttp;
  }

  // Paso 6: extraer y validar el verso devuelto por el modelo
  const datos = await respuesta.json();
  const contenido =
    datos &&
    datos.choices &&
    datos.choices[0] &&
    datos.choices[0].message &&
    typeof datos.choices[0].message.content === 'string'
      ? datos.choices[0].message.content
      : '';

  let verso = contenido.trim();

  if (verso === '') {
    throw new Error('El modelo de texto devolvió un verso vacío.');
  }

  // Si supera los 200 caracteres, recortar en el último salto de línea disponible o a 200 caracteres
  if (verso.length > 200) {
    const ultimoSalto = verso.lastIndexOf('\n', 200);
    if (ultimoSalto > 0) {
      verso = verso.slice(0, ultimoSalto).trim();
    } else {
      verso = verso.slice(0, 200).trim();
    }
    console.warn(
      'Aviso: el verso superaba los 200 caracteres y se recortó para respetar el límite del modelo de voz.'
    );
  }

  return verso;
}

// Paso 7: guardar el verso en versos/mundo_<id>.txt
function guardarVerso(id, verso) {
  if (!fs.existsSync(CARPETA_VERSOS)) {
    fs.mkdirSync(CARPETA_VERSOS, { recursive: true });
  }

  const rutaArchivo = obtenerRutaVerso(id);
  fs.writeFileSync(rutaArchivo, verso, 'utf-8');
  return rutaArchivo;
}

// Paso 8: leer el verso guardado desde el archivo .txt
function leerVerso(ruta) {
  return fs.readFileSync(ruta, 'utf-8').trim();
}

module.exports = {
  obtenerRutaVerso,
  escribirVerso,
  guardarVerso,
  leerVerso
};
