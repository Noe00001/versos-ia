# PROMPT.md — Bitácora de construcción con IA

## A. Declaración

**Usé IA: sí.**

---

## B. Herramienta y modelo

- **Herramienta:** Google Antigravity IDE (Agente de programación).
- **Modelo:** Gemini 4 Carbon (Medium).

---

## C. Prompt inicial completo

Solicitud inicial enviada en el entorno de trabajo junto con el archivo de guía del taller (`taller-versos-ia.md`):

```text
Sigue los pasos de este archivo .MD y que si necesita que yo configure algo manualmente como la GROQ APY KEY lo notifique de inmediato
```

Especificación base aplicada del taller para guiar la generación del código bajo las reglas vistas en clase:

```text
Actúa como un instructor de Node.js para principiantes del SENA.
Quiero construir un programa de consola llamado "versos-ia".

CONTEXTO: solo conozco estos temas: process.argv, módulos con require,
el módulo nativo fs (writeFileSync, readFileSync, existsSync, mkdirSync),
path, npm (init, install, scripts), el paquete object-hash, variables de
entorno con .env y process.loadEnvFile, async/await con try/catch y el fetch
nativo de Node.

OBJETIVO:
1. Recibir por parámetros una situación, un mundo y 3 sentimientos, y
   guardarlos en un objeto JSON en data/mundo_<id>.json.
2. Leer ese JSON y enviarlo con fetch a la API de un modelo de lenguaje para
   que escriba un verso literario corto (máximo 200 caracteres). Guardarlo en
   versos/mundo_<id>.txt.
3. Enviar ese verso con fetch a la API de un modelo de texto a voz y guardar
   el audio (bytes) en audios/mundo_<id>.wav.

RESTRICCIONES:
- No uses dotenv, axios, SDK de proveedores, librerías de audio, readline,
  commander ni frameworks.
- Código simple, con comentarios en español numerados ("paso 1", "paso 2"...).
- Las API keys se leen del archivo .env y nunca se escriben en el código.
- Si el .txt o el audio ya existen, no vuelvas a llamar a las APIs.
- Divide el código en src/index.js, src/mundo.js, src/verso.js y src/voz.js.

SERVICIOS: texto con Groq (openai/gpt-oss-20b), voz con Groq Orpheus
(canopylabs/orpheus-v1-english).

FORMA DE RESPONDER: dame un archivo a la vez, explica cada bloque en 2 líneas
y no uses nada que no esté en el CONTEXTO.
```

---

## D. Iteraciones y pasos clave del desarrollo

### Iteración 1 — Validación de argumentos y cálculo determinista del `id` (`src/mundo.js`)
- **Qué se pidió / diseñó:** Recibir exactamente 5 parámetros desde `process.argv.slice(2)`, comprobar que ninguno fuera vacío o solo espacios, verificar que los 3 sentimientos fueran distintos sin distinguir mayúsculas/minúsculas y calcular el `id` con `object-hash` sin incluir `creadoEn`.
- **Qué generó la IA:** La función `crearMundo(args)` con validaciones explícitas usando `trim()`, `toLowerCase()` y `objectHash({ situacion, mundo, sentimientos }).slice(0, 8)`, además de `guardarMundo` y `leerMundo`.
- **Qué hice con la respuesta:** Ejecuté una prueba en consola enviando dos veces los mismos datos en momentos distintos y verifiqué que ambos objetos produjeran exactamente el mismo `id` (`14734373`) aunque `creadoEn` cambiara.

### Iteración 2 — Prompt de sistema y control de longitud del verso (`src/verso.js`)
- **Qué se pidió / diseñó:** Consultar la API de Groq con `fetch` y `AbortSignal.timeout(30000)`, construir el mensaje `system` insertando `${idioma}` desde `VERSO_IDIOMA`, prohibir markdown/comillas/emojis y asegurar que el texto nunca supere los 200 caracteres admitidos por Orpheus.
- **Qué generó la IA:** La función `escribirVerso(mundo)` que envía `JSON.stringify(mundo)` como mensaje del usuario, valida que la respuesta no venga vacía y aplica recorte inteligente buscando el último salto de línea antes del carácter 200 (`verso.lastIndexOf('\n', 200)`).
- **Qué hice con la respuesta:** Revisé el mensaje de sistema para asegurarme de pedir máximo 180 caracteres (dejando un margen de seguridad de 20 caracteres frente al tope de 200 de la API de voz) y agregué un aviso claro en consola en caso de recorte.

### Iteración 3 — Conversión binaria del audio WAV y manejo de errores en español (`src/voz.js` y `src/index.js`)
- **Qué se pidió / diseñó:** Enviar el verso leído del archivo `.txt` a la API de voz con `AbortSignal.timeout(60000)`, convertir la respuesta binaria con `Buffer.from(await respuesta.arrayBuffer())`, comprobar la cabecera `RIFF` y traducir todos los códigos de estado HTTP (400, 401/403, 402/429, 404/410, `TypeError`, `TimeoutError`) al español sin mostrar trazas técnicas ni claves.
- **Qué generó la IA:** El módulo `src/voz.js` compatible con respuestas binarias directas (Groq Orpheus) y respuestas JSON en base64 (Cloudflare Aura-2), junto con `obtenerMensajeError(error)` en `src/index.js`.
- **Qué hice con la respuesta:** Probé `src/index.js` con argumentos faltantes, argumentos vacíos y sentimientos repetidos (`"Miedo"` y `"miedo"`) para verificar que terminara con `process.exitCode = 1` y mostrara el ejemplo de uso en español.

---

## E. Cambios propios y ajustes realizados sobre la propuesta inicial

1. **Separación estricta de responsabilidades entre módulos:**  
   En lugar de construir rutas y llamar a `fs.writeFileSync` dentro de `src/index.js`, delegué `guardarVerso`/`leerVerso` a `src/verso.js` y `guardarAudio` a `src/voz.js`. Así `src/index.js` se limita exclusivamente a orquestar los 3 pasos y manejar los errores (criterio 4 de la rúbrica).
2. **Lectura obligatoria desde disco entre pasos:**  
   En lugar de pasar en memoria el objeto `mundoNuevo` a `escribirVerso` o la cadena `versoGenerado` a `generarVoz`, obligué al flujo a releer `data/mundo_<id>.json` con `leerMundo(rutaMundo)` y `versos/mundo_<id>.txt` con `leerVerso(rutaVerso)`. Esto garantiza que cada paso consuma lo persistido en el paso anterior y funcione igual cuando se retoma una ejecución parcial.
3. **Detección del requisito de términos del modelo Orpheus en Groq (estado 400):**  
   Groq rechaza con código `400` la primera llamada a `canopylabs/orpheus-v1-english` si el usuario aún no ha aceptado los términos del modelo en la consola web. Ajusté `obtenerMensajeError` para detectar la palabra `terms` en el detalle de error y mostrar una instrucción clara en español sin imprimir claves ni el JSON crudo.

---

## F. Explicación con mis propias palabras de una línea clave del código

```js
const marcaWav = bytes.toString('ascii', 0, 4);
```

Cuando descargamos el audio con `Buffer.from(await respuesta.arrayBuffer())`, `bytes` contiene miles de números binarios que representan todo el archivo. Todo archivo de audio en formato `.wav` auténtico guarda en sus primeros 4 bytes las letras `R`, `I`, `F`, `F` en código ASCII. Esa línea lee únicamente desde la posición `0` hasta la `4` como texto ASCII para confirmar que realmente recibimos un audio WAV válido y no una página HTML o un mensaje de error disfrazado antes de guardarlo en `audios/`.

---

## G. Un error encontrado durante el desarrollo y cómo se resolvió

- **Mensaje de error:**
  ```text
  npm warn gitignore-fallback No .npmignore file found, using .gitignore for file exclusion.
  npm error code EPERM
  npm error syscall open
  npm error path C:\Users\User\AppData\Local\npm-cache\_cacache\tmp\...
  ```
- **Causa:** Al ejecutar `npm publish --dry-run` dentro de un entorno restringido de terminal, npm intentó abrir archivos temporales en la carpeta global `AppData\Local\npm-cache` fuera del directorio de trabajo permitido.
- **Cómo se resolvió:** Se indicó una carpeta de caché temporal con permisos de escritura (`--cache`) o ejecución normal en la terminal del usuario, confirmando que con `.gitignore` activo se empaquetan solo los archivos del código fuente (excluyendo `.env`), mientras que al renombrarlo a `.gitignore.off` aparece `.env` dentro del listado de `Tarball Contents`.
