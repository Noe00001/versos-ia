# versos-ia

**versos-ia** es una aplicación de consola en Node.js diseñada para estudios de videojuegos que ambienta pantallas de carga de mundos imaginarios. A partir de una situación, la descripción de un mundo y 3 sentimientos recibidos por consola:

1. Valida los parámetros y guarda la ficha del mundo en un archivo JSON único (`data/mundo_<id>.json`).
2. Consulta el archivo JSON guardado y solicita a un modelo de lenguaje un verso literario breve (`versos/mundo_<id>.txt`).
3. Lee el verso generado y lo envía a un modelo de texto a voz para producir el audio narrado en formato WAV (`audios/mundo_<id>.wav`), reutilizando archivos previos para ahorrar cuota gratuita.

---

## Configuración e instalación

1. Entra en la carpeta del proyecto e instala las dependencias:

   ```bash
   cd versos-ia
   npm install
   ```

2. Crea tu archivo `.env` copiando la plantilla `.env.example`:

   ```bash
   cp .env.example .env
   ```

3. Edita `.env` y pega tu clave gratuita de Groq (`gsk_...`) en `TEXTO_API_KEY` y `VOZ_API_KEY`:

   ```env
   TEXTO_API_KEY=tu_clave_de_groq
   TEXTO_URL=https://api.groq.com/openai/v1/chat/completions
   TEXTO_MODELO=openai/gpt-oss-20b
   VOZ_API_KEY=tu_clave_de_groq
   VOZ_URL=https://api.groq.com/openai/v1/audio/speech
   VOZ_MODELO=canopylabs/orpheus-v1-english
   VOZ_NOMBRE=hannah
   VERSO_IDIOMA=English
   ```

   > **Nota importante sobre Orpheus en Groq:** la primera vez que uses `canopylabs/orpheus-v1-english`, Groq puede pedirte aceptar los términos del modelo en su consola web antes de habilitar las peticiones por API.

---

## Ejemplo de uso

Recuerda envolver entre comillas la situación y el mundo, y usar el doble guion (`--`) después de `npm start`:

```bash
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
```

**Primera ejecución:**

```text
Paso 1: mundo guardado en data/mundo_93a58821.json
Paso 2: verso guardado en versos/mundo_93a58821.txt
Paso 3: audio guardado en audios/mundo_93a58821.wav
Listo. Escucha la carpeta audios/
```

**Segunda ejecución con los mismos datos (reutilización sin consumir cuota):**

```text
Paso 1: mundo guardado en data/mundo_93a58821.json
Paso 2: el verso ya existía, no se llamó al modelo de texto.
Paso 3: el audio ya existía, no se llamó al modelo de voz.
Listo. Escucha la carpeta audios/
```

---

## Estructura de carpetas

```text
versos-ia/
├── src/
│   ├── index.js     # Orquesta los pasos 1 a 3, ahorro de cuota y errores en español
│   ├── mundo.js     # Valida argumentos, calcula el hash y guarda/lee el JSON
│   ├── verso.js     # Consulta al modelo de texto (fetch) y guarda/lee el .txt
│   └── voz.js       # Consulta al modelo de voz (fetch), valida RIFF y guarda el .wav
├── data/            # Archivos JSON generados (ignorados en Git)
├── versos/          # Versos literarios .txt generados (ignorados en Git)
├── audios/          # Audios narrados .wav generados (ignorados en Git)
├── evidencias/      # Capturas y evidencias de ejecución del taller
├── .env             # Claves privadas (NO se sube a Git)
├── .env.example     # Plantilla pública de variables de entorno
├── .gitignore       # Archivos excluidos de Git y de npm publish
├── PROMPT.md        # Declaración y bitácora de construcción con IA
├── package.json     # Configuración del paquete y script npm start
└── README.md        # Documentación del proyecto y reflexiones
```

---

## Servicios elegidos

- **Modelo de lenguaje (texto):** [Groq Cloud](https://console.groq.com/docs/models) — Modelo `openai/gpt-oss-20b` ([Crear API Key](https://console.groq.com/keys) · [Límites del plan gratuito](https://console.groq.com/docs/rate-limits)).
- **Modelo de texto a voz (audio):** [Groq · Orpheus V1 English](https://console.groq.com/docs/text-to-speech) — Modelo `canopylabs/orpheus-v1-english`, voz `hannah`, salida `wav`.

*(El módulo `src/voz.js` también es compatible con Cloudflare Workers AI `@cf/deepgram/aura-2-es` cambiando `VOZ_URL`, `VOZ_API_KEY`, `VOZ_NOMBRE` y `VERSO_IDIOMA=español` en `.env`).*

---

## Experimento `npm publish --dry-run` (con y sin `.gitignore`)

- **Con `.gitignore` activo:** al ejecutar `npm publish --dry-run`, npm utiliza las reglas de `.gitignore` (porque no existe `.npmignore`) y empaqueta únicamente los archivos públicos del código fuente (`package.json`, `README.md`, `PROMPT.md`, `.env.example` y `src/*.js`), dejando por fuera `.env`, `data/`, `versos/` y `audios/`.
- **Con `.gitignore` renombrado a `.gitignore.off`:** al repetir `npm publish --dry-run`, npm incluye dentro del paquete el archivo **`.env`** junto con cualquier carpeta generada (`data/`, `versos/`, `audios/`).
- **Por qué es peligroso:** publicar un paquete en el registro público de npm sin excluir `.env` expone nuestras API keys privadas a cualquier persona o bot en internet, permitiendo que terceros consuman nuestra cuota, generen cobros no autorizados o bloqueen nuestra cuenta.

---

## Preguntas de reflexión

1. **¿Por qué el `id` se calcula sin la fecha? ¿Qué pasaría si la incluyeras?**  
   El `id` se calcula solo con `{ situacion, mundo, sentimientos }` para que los mismos parámetros produzcan siempre exactamente el mismo identificador determinista. Si incluyéramos `creadoEn`, cada milisegundo cambiaría el hash resultante, creando archivos nuevos en cada ejecución e impidiendo reutilizar el verso y el audio para ahorrar cuota.

2. **¿Por qué el idioma del verso debe coincidir con el idioma de la voz?**  
   Porque cada modelo fonético de texto a voz entrena su pronunciación para un idioma específico (`Orpheus V1 English` pronuncia fonemas del inglés). Cuando un modelo en inglés intenta leer un verso en español, aplica reglas fonéticas inglesas a sílabas y tildes españolas, produciendo un acento robótico y palabras casi ininteligibles.

3. **¿Qué diferencia hay entre una respuesta JSON de texto y una respuesta con los bytes de un audio? ¿Qué es base64?**  
   Una respuesta JSON contiene caracteres de texto estructurados legibles por humanos que se procesan con `respuesta.json()`, mientras que un audio contiene bytes binarios crudos (muestras de sonido y cabeceras `RIFF`) que se leen con `arrayBuffer()` y `Buffer.from()`. Base64 es un esquema que codifica bytes binarios usando solo caracteres ASCII seguros para poder transportarlos dentro de campos de texto como un JSON.

4. **¿Qué pasaría si guardas el audio con `'utf-8'`? ¿Por qué?**  
   El archivo `.wav` quedaría corrupto y ningún reproductor podría abrirlo o sonaría como ruido dañado. Esto sucede porque UTF-8 interpreta los bytes como texto y reemplaza cualquier secuencia binaria que no sea un carácter válido por el símbolo de reemplazo (`EF BF BD`), alterando el tamaño y destruyendo las muestras de onda originales.

5. **¿Qué pasos consumen cuota gratuita y cómo evitaste repetirlos?**  
   Consumen cuota gratuita el Paso 2 (petición `POST` al modelo de lenguaje para redactar el verso) y el Paso 3 (petición `POST` al modelo de voz para sintetizar el WAV). Evitamos repetirlos calculando un `id` determinista con `object-hash` y comprobando con `fs.existsSync` si `versos/mundo_<id>.txt` y `audios/mundo_<id>.wav` ya existen antes de invocar `fetch`.

6. **Si usaste IA: ¿qué fue lo más difícil de pedirle y qué parte tuviste que corregir tú?**  
   Lo más difícil fue acotar el prompt para que respetara únicamente las herramientas vistas en clase sin introducir librerías externas como `dotenv` o SDKs y cuidando el límite de 200 caracteres de Orpheus. Hubo que revisar y ajustar el mensaje de sistema, la validación del encabezado binario `RIFF` y los mensajes de error en español para no exponer detalles técnicos ni claves.
