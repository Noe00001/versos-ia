const fs = require('fs');
const path = require('path');
const objectHash = require('object-hash');

// Paso 1: definir la ruta de la carpeta data a partir de la ubicación de este módulo
const CARPETA_DATA = path.join(__dirname, '..', 'data');

const EJEMPLO_USO =
  'Ejemplo de uso:\n' +
  'npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza';

// Función auxiliar para crear un error de validación identificable
function crearErrorValidacion(mensaje) {
  const error = new Error(`${mensaje}\n${EJEMPLO_USO}`);
  error.esValidacion = true;
  return error;
}

// Paso 2: validar los 5 argumentos y construir el objeto del mundo con su id único
function crearMundo(args) {
  // Validar que lleguen exactamente 5 argumentos
  if (!Array.isArray(args) || args.length !== 5) {
    throw crearErrorValidacion(
      `Debes enviar exactamente 5 argumentos (situación, mundo y 3 sentimientos), pero enviaste ${Array.isArray(args) ? args.length : 0}.`
    );
  }

  // Validar que ningún argumento esté vacío o tenga solo espacios
  const limpios = [];
  for (let i = 0; i < args.length; i++) {
    const texto = String(args[i]).trim();
    if (texto === '') {
      throw crearErrorValidacion(
        `El argumento en la posición ${i + 1} no puede estar vacío ni contener solo espacios.`
      );
    }
    limpios.push(texto);
  }

  const situacion = limpios[0];
  const mundo = limpios[1];
  const sentimientos = [limpios[2], limpios[3], limpios[4]];

  // Validar que los 3 sentimientos sean distintos (sin distinguir mayúsculas de minúsculas)
  const s1 = sentimientos[0].toLowerCase();
  const s2 = sentimientos[1].toLowerCase();
  const s3 = sentimientos[2].toLowerCase();

  if (s1 === s2 || s1 === s3 || s2 === s3) {
    throw crearErrorValidacion(
      'Los 3 sentimientos deben ser distintos entre sí (sin importar mayúsculas o minúsculas).'
    );
  }

  // Paso 3: calcular el id con los primeros 8 caracteres del hash (sin incluir creadoEn)
  const hashCompleto = objectHash({ situacion, mundo, sentimientos });
  const id = hashCompleto.slice(0, 8);

  return {
    id,
    situacion,
    mundo,
    sentimientos,
    creadoEn: new Date().toISOString()
  };
}

// Paso 4: guardar el objeto del mundo en data/mundo_<id>.json
function guardarMundo(objetoMundo) {
  if (!fs.existsSync(CARPETA_DATA)) {
    fs.mkdirSync(CARPETA_DATA, { recursive: true });
  }

  const rutaArchivo = path.join(CARPETA_DATA, `mundo_${objetoMundo.id}.json`);
  const contenidoJson = JSON.stringify(objetoMundo, null, 2);
  fs.writeFileSync(rutaArchivo, contenidoJson, 'utf-8');

  return rutaArchivo;
}

// Paso 5: leer y convertir el archivo JSON guardado en disco
function leerMundo(ruta) {
  const texto = fs.readFileSync(ruta, 'utf-8');
  return JSON.parse(texto);
}

module.exports = {
  crearMundo,
  guardarMundo,
  leerMundo
};
