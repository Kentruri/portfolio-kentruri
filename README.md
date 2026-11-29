# Portafolio de Kevin Trujillo

Una pizarra de trabajo en React: una línea roja de marcador baja con el scroll por toda la página, con un punto rojo en la punta, y va dibujando cada sección a su paso, como un evento que recorre la arquitectura que construyo. En el inicio estás tú en versión caricatura, saludando; al bajar, tu versión chiquita camina junto a la punta de la línea hasta el contacto. Tiene pizarra blanca (modo claro) y pizarra de vidrio con marcadores de neón (modo oscuro), en español e inglés.

## Arrancar

Necesitas Node 22 o superior.

```sh
npm install
npm run dev        # http://127.0.0.1:5183
npm run build      # genera dist/
npm run preview    # sirve dist/ para revisarlo
```

## Dónde está cada cosa

| Qué | Archivo |
| :-- | :-- |
| Todos los textos, en español e inglés | `src/content/copy.ts` |
| Correo, LinkedIn, GitHub y CV | `src/content/copy.ts` (`EMAIL`, `LINKS`) y `public/cv/` |
| Certificaciones y cursos | `src/data/certifications.ts` e insignias en `public/img/badges/` |
| Proyectos | `src/data/projects.ts` |
| Imanes del stack | `src/data/stack.ts` |
| Foto o avatar del inicio | `src/data/profile.ts` y `public/img/`, `public/avatar/` |
| Colores de las dos pizarras | `src/styles.css` (`:root` y `.dark`) |
| La línea roja que baja con el scroll | `src/components/Thread.tsx` |

## Proyectos

Los proyectos están en un carrusel 3D de 360 grados: las pantallas van pegadas alrededor de un cilindro y se ven de una en una, con las vecinas asomando de lado por la curva. Se gira con las flechas, con los números 01 a 07, arrastrando (un arrastre rápido sigue girando y se detiene en la pantalla más cercana) o con las flechas del teclado. La pantalla del frente reproduce su recorrido en video, grabado usando el producto real, con botón de pausa; las demás muestran su póster. Debajo va la historia del proyecto del frente y sus seis capturas, que se abren en un visor (flechas para pasar, Esc para cerrar). Con movimiento reducido el carrusel salta en vez de girar y el video espera a que lo pongan a correr.

Los textos están en `src/data/projects.ts` y los archivos en `public/projects/<id>/`: `video.mp4`, `poster.webp`, `s1.webp` a `s6.webp` y sus miniaturas `t1.webp` a `t6.webp`. Para agregar uno:

```ts
{
  id: 'mi-proyecto',              // carpeta en public/projects/
  name: 'Mi proyecto',
  context: { es: 'Empresa', en: 'Company' },
  years: { es: '2026', en: '2026' },
  summary: { es: 'Qué es.', en: 'What it is.' },
  role: { es: 'Qué hice yo.', en: 'What I did.' },
  stack: ['React', 'Laravel'],
  shots: [{ es: 'Qué muestra la captura 1', en: '...' }],   // una por captura
  note: { es: 'Cómo se cuidaron los datos.', en: '...' },  // opcional
  links: [{ label: { es: 'Ver', en: 'View' }, href: { es: 'https://...', en: 'https://...' } }],
}
```

Cómo se grabaron y cómo regrabarlos: `projects-media/README.md`.

## Tu avatar animado

Son dos versiones del mismo avatar. En el inicio estás tú en caricatura. Al bajar, el grande se queda quieto en pantalla mientras la página sigue, se encoge hacia su cabeza hasta el tamaño del chiquito y se convierte en tu versión chibi, con las cabezas alineadas. El cambio dura casi una pantalla de scroll y sigue al scroll con un resorte suave, así hasta un giro rápido de la rueda se ve como un solo movimiento. Luego el chiquito baja hasta la línea roja y te sigue como un personaje de videojuego. Si subes, vuelve a ser el grande.

### Tú, en el inicio

- **Dónde está**: centrado, delante de tu nombre en letras gigantes, de la cintura para arriba, saludando con una mano y con el marcador rojo en la otra. En teléfonos y tablets (menos de 1024 px) se para justo debajo del nombre, con el pelo bajo la línea roja, para que el nombre completo se lea.
- **Cómo se mueve**: el cuerpo y el brazo son capas que se mueven con resortes, sin deformar la imagen, y la cabeza es 3D (`src/lib/puppet.ts` decide el movimiento y `src/lib/avatarGL.ts` lo dibuja con WebGL):
  - **la cabeza gira hacia el mouse en 3D**, como la de una persona: la imagen de tu cabeza va sobre una malla con relieve (un cráneo redondo que sale del contorno de la cabeza, la nariz adelante, las orejas a los lados) y la tarjeta gráfica la gira en cada cuadro, con perspectiva. Detrás va la parte de atrás del cráneo, que solo asoma en el borde del giro, así la cabeza nunca se ve cortada detrás de la oreja. El giro es continuo, sin saltos entre imágenes;
  - **parpadea con ojos cerrados de verdad** en cualquier ángulo. Gemini hizo tu misma imagen con los ojos cerrados, y se funde durante unos cuadros. A veces parpadea dos veces;
  - **cada pocos segundos hace algo**: guiña, asiente o sonríe con los ojos cerrados y saluda;
  - **saluda** desde el codo al cargar, al pasar el cursor y al hacer clic;
  - respira y se mece un poco, con la cabeza incluida, así el cuello no se desliza sobre la camiseta.
- **Archivos**: las capas están en `public/avatar/hero-*.webp` (las `@2x` son para pantallas grandes con más densidad de píxeles) y el componente es `src/components/HeroAvatar.tsx`. Sin WebGL se dibuja plano en un canvas 2D.

### Tú en chiquito, junto a la línea

`src/lib/miniPuppet.ts`, `src/components/Protagonist.tsx` (desde 1280 px) y `src/components/CompactRider.tsx` (teléfonos y tablets). El mini Kevin:

- nace del avatar grande: el grande se encoge hacia su cabeza y su cuerpo se funde en el cuerpo chibi;
- se desliza hasta la punta de la línea con un resorte de velocidad limitada, así no da saltos bruscos cuando la línea cambia de sección;
- camina por el margen junto a ella, dando pasos mientras haces scroll e inclinándose con la velocidad;
- mira el cursor cuando te detienes y parpadea igual que el grande;
- reacciona en cada sección: salta y saluda en proyectos, guiña en experiencia, salta en stack, sonríe en certificaciones, mira hacia arriba pensando en arquitectura;
- en las escenas fijas (Experiencia y Arquitectura), mientras el punto rojo recorre la escena, él se queda completamente quieto en el margen, a la vista: no camina ni se mueve con el scroll;
- sigue la punta de la línea en la pantalla, así un scroll rápido o "volver arriba" nunca lo deja atrás;
- aterriza parado sobre el borde de abajo del tablero de contacto, a la izquierda, saludando, a la vista aunque llegues al final de la página;
- al pasarle el cursor, se mece un poco de lado a lado y sonríe con los ojos cerrados;
- sus brazos salen de debajo de las mangas y su lienzo deja espacio a los lados, así un brazo levantado nunca se corta.

Desde 1280 px viaja por toda la página. En teléfonos y tablets (menos de 1280 px) un mini más pequeño viaja por el borde derecho de la pantalla, a la altura de la punta de la línea roja: se ve entero donde el borde está libre y se sale de la pantalla cuando pasa al lado un texto, una etiqueta, un botón, un enlace o una imagen, así que nunca tapa nada. Aparece cuando el grande sale del inicio (el grande se encoge un poco y se desvanece), se queda quieto en las escenas fijas y al final aterriza pequeño en la esquina inferior derecha del tablero de contacto, debajo de los botones. Con movimiento reducido, los dos quedan quietos.

### Bordes

Las capas del avatar grande salen de tu imagen ampliada al doble con IA (waifu2x), así el pelo, el cuello y los bordes se ven nítidos en pantallas grandes, y la tarjeta gráfica las lee con mipmaps para que sigan nítidas en cualquier tamaño.

`avatar/tools/matte.py` recorta usando el fondo gris liso de las imágenes y les da a los píxeles del borde el color del interior. Así no queda línea clara en la pizarra oscura ni línea oscura en la clara. Además, `build_hero.py` quita el brillo claro que el render deja en el contorno (el cuello, los lados de la cabeza, las orejas) y los huecos claros entre los dedos. Las capas se cortan siguiendo el contorno de cada parte, así al saludar o caminar no queda ninguna línea ni copia de una mano en otra capa.

### Cómo rehacerlo

En `avatar/` está el proceso (`BRIEF.md` lo cuenta). En `avatar/v2/` van las imágenes de Gemini:

- `kevin-toon.png` y `kevin-toon-closed.png`: el avatar grande, con ojos abiertos y cerrados;
- `kevin-toon-2x.png` y `kevin-toon-closed-2x.png`: las mismas, ampliadas al doble con waifu2x (unlimited.waifu2x.net, modelo swin_unet_v3 art, reducción de ruido baja, escala 2x). De la de ojos cerrados solo se usa la cara;
- `kevin-chibi.png` y `kevin-chibi-closed.png`: el chiquito, igual.
- `kevin-toon-r.png`: la cabeza girada a la derecha que hizo Gemini para la versión de tres poses. Ya no se usa.

Para cada una:

1. Recórtala con `avatar/tools/cutout.swift`.
2. Saca los puntos de la cara con `avatar/tools/landmarks.swift`.
3. Corre los scripts (necesitan numpy, pillow y opencv-python; `build_hero.py` también necesita `cwebp`, que viene con `brew install webp`):

```sh
python3 avatar/tools/build_hero.py avatar/v2 .
python3 avatar/tools/build_chibi_layers.py avatar/v2 .
```

Si la pose cambia, hay que ajustar en esos scripts los cortes y los puntos de giro.

## Orden de la página

Inicio, Proyectos, Sobre mí, Experiencia, Stack, Certificaciones, Arquitectura y Contacto. Los proyectos van segundos porque es lo primero que buscan los reclutadores.

## Fotos

- `fotos/kevin-original.jpg`: la foto original.
- `fotos/kevin-sin-logo.jpg`: la misma foto sin el logo de la camiseta (retoque local con OpenCV: relleno de baja frecuencia más textura de tela tomada de la misma camiseta).
- `fotos/kevin-recorte.png`: recorte sin fondo (Vision de macOS).
- `public/img/kevin-polaroid.webp`: tu foto en 4:5 (ya no se usa en la página; queda por si la quieres de vuelta).
- `avatar/propuestas/`: las propuestas de Artlist, las opciones de ojos y un video del recorrido (`recorrido-avatar.mp4`).
- `avatar/v2/`: las imágenes de Gemini que usa la web (grande y chiquito, ojos abiertos y cerrados), con sus recortes y puntos de la cara.
- `public/avatar/hero-*.webp`: las capas de tu avatar de caricatura (cuerpo, brazo, cabeza, ojos cerrados y la parte de atrás del cráneo), en tamaño normal y `@2x`, más `hero-depth.png`, el relieve de la cabeza 3D.
- `public/og-image.jpg`: captura del inicio para compartir en redes.

## Accesibilidad y rendimiento

- Con `prefers-reduced-motion` no hay scroll suave, ni escenas fijadas, ni física: todo se ve completo y quieto.
- En pantallas demasiado bajas para la escena de Arquitectura (un teléfono de 360x640, uno en horizontal o un portátil de poca altura), sus seis pasos se apilan en vez de fijarse, así ninguna tarjeta queda cortada. En las demás, el diagrama se achica lo justo para que la tarjeta más larga quepa debajo.
- Navegación con teclado, enlace para saltar al contenido y foco visible.
- La física de los imanes se carga aparte y solo corre mientras la sección está en pantalla.

## Publicar

Está publicado en https://kentruri-portfolio.vercel.app (proyecto `kentruri-portfolio` en Vercel), y el código está en https://github.com/Kentruri/portfolio-kentruri (público). `.gitignore` deja fuera del repositorio tus fotos, los experimentos del avatar, las capturas de revisión de diseño y los scripts y notas de grabación que nombran ambientes de clientes; siguen en la copia local. Cada push a `main` en GitHub se publica solo en Vercel. Para publicar sin hacer push, desde esta carpeta: `npx vercel@latest deploy --prod`. `.vercelignore` deja fuera las fuentes del avatar, las fotos y las herramientas de grabación; sus reglas llevan `/` al inicio, porque una regla como `avatar` sin barra también deja fuera `public/avatar`. Antes de publicar, revisa que los textos de "Mi parte" en cada proyecto digan exactamente lo que hiciste.
