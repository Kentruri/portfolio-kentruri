# Tu avatar: cómo se hizo

Lo que pidió Kevin (2026-11-27):

- un avatar suyo estilo personaje 3D animado, parecido a él;
- con torso y manos, centrado en el inicio, como el portafolio 3D que mostró de ejemplo;
- al hacer scroll, que aparezca un robot en el espíritu de Astro Bot, con su cara animada;
- animaciones fluidas, nada que se vea falso;
- para el scroll, la referencia es rüpal.de y pcmp.jp: un protagonista que persiste y se transforma.

## Versión actual (todo gratis)

1. **La caricatura**: Gemini (en su cuenta Pro), a partir de su foto y de la versión animada de Artlist. Se le pidió menos realismo (tipo juguete de vinilo), de la cintura para arriba, saludando con una mano y con el marcador rojo en la otra. Está en `v2/kevin-toon.png`. Gemini no dejó descargar, así que se armó con capturas en mosaico a resolución completa (1024 px).
2. **Recorte y puntos de la cara** con Vision de macOS:
   - `tools/cutout.swift` genera `v2/kevin-toon-cut.png`;
   - `tools/landmarks.swift` genera `v2/landmarks.json`.
3. **Más resolución con IA**: las imágenes de Gemini salen de 1024 px y en una pantalla retina el avatar se dibuja a unos 1160 px, así que se veía borroso. waifu2x (unlimited.waifu2x.net, gratis y en el navegador, modelo swin_unet_v3 art, reducción de ruido baja, 2x) las amplió a 2048 px: `v2/kevin-toon-2x.png` y `v2/kevin-toon-closed-2x.png`. Tampoco dejó descargar, así que se capturó en mosaico.
4. **Capas del muñeco**: `tools/build_hero.py` separa cuerpo, antebrazo con mano, cabeza con su cuello hasta la camiseta, ojos cerrados y la parte de atrás del cráneo. Las formas se miden en la imagen de 1024 px (donde Vision encontró los puntos de la cara) y los bordes salen de la de 2048 px. Escribe `public/avatar/hero-*.webp` en dos tamaños (normal y `@2x`), el relieve de la cabeza (`hero-depth.png`) y `src/data/heroRig.ts`.
5. **Animación del inicio**: `src/lib/puppet.ts` decide el movimiento (resortes, parpadeos, guiños, saludo, respiración) y `src/lib/avatarGL.ts` lo dibuja todo en un solo canvas WebGL. El cuerpo y el brazo son piezas rígidas; nada se deforma, que era lo que se veía falso en la versión anterior.
6. **Cabeza 3D**: la imagen de la cabeza va sobre una malla con relieve: un domo que sale del contorno del cráneo (redondo como una esfera, así el contorno es justo donde la superficie da la vuelta), la nariz, las cejas, las mejillas y la boca un poco adelante, las orejas a los lados y un cuello fijo en la camiseta. La tarjeta gráfica la gira hacia el mouse en cada cuadro, con perspectiva y hasta unos 15 grados. Detrás va la mitad de atrás del mismo cráneo, que solo se ve en el borde del giro.
7. **Parpadeo real**: Gemini rehízo la misma imagen con los ojos cerrados (`v2/kevin-toon-closed.png`). Va sobre la misma malla, así el parpadeo y el guiño funcionan en cualquier ángulo.
8. **Bordes limpios**: `tools/matte.py` recorta desde el fondo gris y les da a los bordes el color del interior. `build_hero.py` además quita el brillo claro del contorno (cuello, lados de la cabeza, orejas) y los huecos claros entre los dedos.
   **Articulaciones sin cortes**: el antebrazo del grande se corta siguiendo su propio contorno (por el fondo donde se separa de la manga y justo en el borde donde la toca), solo gira hacia la cabeza, y el cuerpo queda entero bajo el borde suave del brazo; bajo el codo el corte cruza el contorno justo debajo del pivote. En el mini cada brazo se lleva su mano, su marcador y su borde, va detrás del torso y sale de la manga; las piernas no tienen copia de las manos y se solapan entre los muslos; las zapatillas blancas toman su forma de la máscara de Vision, porque el color no las distingue del piso gris.
9. **Mini Kevin**: Gemini hizo una versión chibi de cuerpo entero (`v2/kevin-chibi.png`), también con su versión de ojos cerrados. `tools/build_chibi_layers.py` la separa en cabeza, cara, torso, brazos y piernas para que camine, salte y salude (`src/lib/miniPuppet.ts`, `src/components/Protagonist.tsx`).

`propuestas/recorrido-avatar.mp4` muestra el recorrido en una pantalla de 1440 px. Está grabado sin aceleración gráfica, así que en un navegador normal se ve más fluido; por eso el scroll va a 3x. `propuestas/cabeza-3d-giro.jpg`, `cabeza-3d-lado.jpg` y `bordes-mano.jpg` muestran el giro, el lado de la cabeza y los bordes en las dos pizarras.

## Historia

- **Gemini, robot y androide**: no le gustaron.
- **Artlist gratis, GPT Image 2.6**: una versión casi realista y otra más animada (`propuestas/`). Se le achicaron los ojos (opción A) y se usó en un medallón con la cara deformada en vivo. A Kevin le pareció demasiado real, hasta daba un poco de miedo, y las animaciones se veían falsas. Por eso se rehízo todo con la caricatura y el muñeco por capas.
- **KevinBot**, un robot 3D en three.js con su cara en el visor: a Kevin no le gustó ("está horrible"). Pidió que fuera su mismo avatar en chiquito, y se reemplazó por mini Kevin.
- **Cara que se desliza sobre la cabeza**: se veía falso.
- **Tres poses de la cabeza** (Gemini la giró a la derecha y la izquierda era su reflejo), fundidas entre sí y luego con cuadros intermedios por puntos de la cara: se veían dos caras a la vez. Se pasó a la cabeza 3D con relieve.
- **Primera cabeza 3D, con un elipsoide**: al girar, el lado de la cabeza se veía como neblina blanca, la cabeza parecía cortada detrás de la oreja y quedaba una mancha gris bajo la oreja. Era el brillo claro del contorno estirado y un relieve más grande que la cabeza. Se cambió por el domo que sale del contorno, con las orejas a los lados y la parte de atrás del cráneo.
- **Cortes rectos en las articulaciones**: el corte vertical del antebrazo dejaba una línea clara junto al brazo al saludar, y en el mini las piernas tenían una copia de cada mano, que aparecía como una segunda mano al mover el brazo. Se rehicieron los cortes y se revisó cada articulación en muchas poses, en las dos pizarras.
- **LivePortrait** (código abierto): el filtro de seguridad automático de Claude Code bloqueó ejecutarlo por ser código descargado. `tools/liveportrait_frames.py` queda listo por si se habilita con una regla de permisos.

## Si algún día se quiere más

- **Gestos completos** (girar todo el cuerpo, reír con la boca abierta): videos cortos con Veo desde su Gemini (tiene la sección Videos), convertidos en cuadros, o LivePortrait si se habilita.
- **Una caricatura 3D real que gire completa**: Hunyuan3D o TRELLIS para pasar la imagen a modelo 3D, y Mixamo para animarla. La cara de un modelo así no parpadea sin más trabajo.
- **Higgsfield** o un plan pago de Artlist: solo con el costo confirmado antes.
