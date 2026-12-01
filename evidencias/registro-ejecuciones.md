# Registro de ejecuciones y evidencias — `versos-ia`

> En esta carpeta se incluyen las copias de los dos audios `.wav` generados (`mundo_62ed257a.wav` y `mundo_d90cf948.wav`). Puedes guardar aquí mismo tus capturas de pantalla (`.png` / `.jpg`) para completar el entregable visual.

---

## 1. Ejecución completa de dos mundos distintos

### Mundo 1 (`id: 62ed257a`)

**Comando:**
```bash
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
```

**Salida:**
```text
Paso 1: mundo guardado en data/mundo_62ed257a.json
Paso 2: verso guardado en versos/mundo_62ed257a.txt
Paso 3: audio guardado en audios/mundo_62ed257a.wav
Listo. Escucha la carpeta audios/
```

- **Verso generado (`166 caracteres`):**
  ```text
  Thunder rolls across the cloud-islands, a jagged drum beneath the moonlit sky.  
  I feel the echo of old skies, fear clenches, but hope sparks in the lightning's glow.
  ```
- **Audio WAV generado:** `721,990 bytes` · Encabezado `RIFF/WAVE` · Duración `15.04 s`.

---

### Mundo 2 (`id: d90cf948`)

**Comando:**
```bash
npm start -- "Un viajero enciende la última lámpara de bioluminiscencia" "Abismalia, una biblioteca sumergida entre corales gigantes" asombro soledad serenidad
```

**Salida:**
```text
Paso 1: mundo guardado en data/mundo_d90cf948.json
Paso 2: verso guardado en versos/mundo_d90cf948.txt
Paso 3: audio guardado en audios/mundo_d90cf948.wav
Listo. Escucha la carpeta audios/
```

- **Verso generado (`161 caracteres`):**
  ```text
  Under coral arches the traveler lifts the last glow,  
  a single lantern's pulse against silent tomes,  
  solitude swells like seafoam, yet calm drifts with stars.
  ```
- **Audio WAV generado:** `695,110 bytes` · Encabezado `RIFF/WAVE` · Duración `14.48 s`.

---

## 2. Segunda ejecución del mismo comando (ahorro de cuota)

```text
> versos-ia@1.0.0 start
> node src/index.js Una tormenta eléctrica amenaza la ciudad flotante Aerópolis, un archipiélago de islas que flotan sobre las nubes nostalgia miedo esperanza

Paso 1: mundo guardado en data/mundo_62ed257a.json
Paso 2: el verso ya existía, no se llamó al modelo de texto.
Paso 3: el audio ya existía, no se llamó al modelo de voz.
Listo. Escucha la carpeta audios/
```

---

## 3. Tres errores provocados con mensaje explicativo en español

1. **Estado 401 — Clave inválida:**
   ```text
   Paso 1: mundo guardado en data/mundo_41ddbc8b.json
   Error: La API key no es válida o no tiene permisos. Revisa tu archivo .env.
   ```
2. **Estado 404 — Modelo o URL inexistentes:**
   ```text
   Paso 1: mundo guardado en data/mundo_41ddbc8b.json
   Error: El modelo o la URL no existen. Revisa tu configuración en el archivo .env.
   ```
3. **`TypeError` — Sin conexión o dominio inválido:**
   ```text
   Paso 1: mundo guardado en data/mundo_41ddbc8b.json
   Error: No se pudo conectar. Revisa tu internet o la URL en tu archivo .env.
   ```

---

## 4. Comparación `npm publish --dry-run`

### Con `.gitignore` activo (`total files: 10` — sin `.env`, `data/`, `versos/` ni `audios/`)
```text
npm notice Tarball Contents
npm notice 286B .env.example
npm notice 7.9kB PROMPT.md
npm notice 8.0kB README.md
npm notice 722.0kB evidencias/mundo_62ed257a.wav
npm notice 695.1kB evidencias/mundo_d90cf948.wav
npm notice 484B package.json
npm notice 4.2kB src/index.js
npm notice 2.9kB src/mundo.js
npm notice 4.3kB src/verso.js
npm notice 3.9kB src/voz.js
```

### Con `.gitignore` desactivado temporalmente como `.gitignore.off` (`total files: 18` — expone `.env`)
```text
npm notice Tarball Contents
npm notice 362B .env
npm notice 286B .env.example
npm notice 41B .gitignore.off
npm notice 7.9kB PROMPT.md
npm notice 8.0kB README.md
npm notice 722.0kB audios/mundo_62ed257a.wav
npm notice 695.1kB audios/mundo_d90cf948.wav
npm notice 283B data/mundo_62ed257a.json
npm notice 286B data/mundo_d90cf948.json
npm notice 722.0kB evidencias/mundo_62ed257a.wav
npm notice 695.1kB evidencias/mundo_d90cf948.wav
npm notice 484B package.json
npm notice 4.2kB src/index.js
npm notice 2.9kB src/mundo.js
npm notice 4.3kB src/verso.js
npm notice 3.9kB src/voz.js
npm notice 166B versos/mundo_62ed257a.txt
npm notice 161B versos/mundo_d90cf948.txt
```

---

## 5. Verificación `git ls-files` (sin `.env` en el repositorio)

```text
.env.example
.gitignore
PROMPT.md
README.md
evidencias/mundo_62ed257a.wav
evidencias/mundo_d90cf948.wav
evidencias/registro-ejecuciones.md
package-lock.json
package.json
src/index.js
src/mundo.js
src/verso.js
src/voz.js
```
