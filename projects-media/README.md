# Videos y capturas de los proyectos

Así se hicieron los videos y las capturas de la sección Proyectos, y así se regraban. Lo que se publica está en `public/projects/<id>/`:

| Archivo | Qué es |
|---|---|
| `video.webm` | El recorrido, 1280x800, 30 fps, VP9. Es la versión que usan casi todos los navegadores, un tercio del peso del MP4 |
| `video.mp4` | El mismo recorrido en H.264, para Safari y navegadores viejos |
| `poster.webp` | El primer cuadro del video, para que no haya un salto al empezar |
| `s1.webp` a `s6.webp` | Capturas a 1600 px, para el visor |
| `t1.webp` a `t6.webp` | Miniaturas a 560 px |

Los textos de cada proyecto están en `src/data/projects.ts`, uno por cada captura en `shots`.

## Cómo se graba

1. **Playwright con Chromium sin ventana.** `cast.cjs` graba la página con el screencast de DevTools: cuadros JPEG nítidos con su hora. También trae un cursor visible con un círculo rojo en cada clic (el modo sin ventana no tiene cursor), y movimientos y scroll suaves (`glide`, `clickEl`, `scrollToY`, `typeIn`).
2. **Los cuadros pasan a MP4** con `frames2mp4` (AVFoundation, H.264). Respeta los tiempos reales y repite el último cuadro en los momentos quietos.
3. **`vp9.py`** hace el WebM con el ffmpeg que trae Playwright (`~/Library/Caches/ms-playwright/ffmpeg-*/ffmpeg-mac`), a partir de los mismos cuadros. Para un video que ya es MP4, `mp4frames` saca sus cuadros primero.
4. **`prep_media.py`** copia el MP4 para la web, hace el póster y pasa las capturas a WebP con miniaturas.

```bash
npm install                                   # playwright-core, en esta carpeta
swiftc -O frames2mp4.swift -o frames2mp4      # una vez
swiftc -O scalemp4.swift -o scalemp4
node study-guide.cjs ./out                    # graba en ./out/study-guide/frames y toma las capturas
./frames2mp4 ./out/study-guide/frames ./out/study-guide/video-web.mp4 30 1600000 - - 1280
python3 vp9.py ./out/study-guide/frames ../public/projects/study-guide/video.webm 38 1280 ~/Library/Caches/ms-playwright/ffmpeg-1013/ffmpeg-mac
```

`cast.cjs` usa el Chromium que Playwright deja en `~/Library/Caches/ms-playwright`. Si cambia de versión, ajusta `chromiumPath`.

## Cada proyecto

| Proyecto | Script | Cómo se grabó |
|---|---|---|
| START Campus | `start-campus.cjs` | En el sitio de prueba del rediseño, con la cuenta demo de estudiante. La contraseña entra por la variable `START_PW`, nunca en un archivo. |
| GoMedicus | `agents/gomedicus-*.cjs` | En local, con una base nueva (`portfolio_gomedicus`) de datos ficticios. Ver `notes/gomedicus.md`. |
| DSA | `agents/dsa-*.cjs` | En local, con una base nueva (`portfolio_dsa`) de datos ficticios. Ver `notes/dsa.md`. |
| Cartmojo | `slideshow.py` | Con las pantallas del producto que publica la web de Cloudnonic. La web actual de Cartmojo es otro producto. |
| Kushki | `kushki.cjs` | En el ambiente de pruebas, sin enviar ningún formulario. |
| IdeoGraphCO | `agents/ideograph-*.cjs` | En local, con el modelo real y la base del backend. Ver `notes/ideograph.md`. |
| Guía Definitiva | `study-guide.cjs` | En el sitio publicado. |

Los scripts y notas que nombran ambientes de prueba de clientes (START, Kushki, DSA y GoMedicus) no se suben al repositorio público: viven solo en la copia local.

## Datos de personas reales

El portafolio es público, así que ningún cuadro muestra datos de personas reales.
- **START Campus.** Su base de prueba es una copia de producción, con becarios reales, muchos menores de edad. `start-anon.cjs` pasa cada respuesta de la API por `anonymize-base.js` (copiado del skill ticket-evidences, con frases de ejemplo en alemán). Los nombres, correos, fotos y textos de los miembros cambian por ejemplos, y las imágenes subidas cambian por degradados neutros. El panel de notificaciones queda fuera porque sus textos traen nombres.
- **DSA y GoMedicus.** Se grabaron en local con datos ficticios.
- **Revisión.** Antes de publicar, revisa a mano las capturas y una hoja de cuadros del video (`sheet.py`).
