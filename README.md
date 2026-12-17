# Una Navidad contigo 🎄

Sitio navideño interactivo listo para GitHub Pages. Edita `config.js` para cambiar los mensajes e imágenes de los 20 regalos y los cinco del camino, además de las frases flotantes en `interactionPhrases`. Las fotos se guardan en `assets/`; cambia el campo `image` a una ruta como `assets/mi-foto-01.jpg`. Los estilos están en `styles.css` y las animaciones en `app.js`.

Después del quinto regalo del sendero aparece la galaxia de recuerdos. Primero se forman los brazos y el corazón; luego llegan los planetas con fotos y frases breves. Sus fotos, títulos, mensajes y fechas salen de los 20 objetos de `gifts` en `config.js`. Para reemplazar una foto, sube el archivo a `assets/` y edita el campo `image` del regalo correspondiente; también puedes añadir `galaxyPhoto` si quieres una foto distinta solo para la galaxia. Las imágenes que aún son ilustraciones se sustituyen allí por fotos existentes de los otros recuerdos para que siempre haya fotografías en órbita. Las frases sobre los planetas se editan en `galaxy.captions` (en el orden de los 20 regalos) o en `galaxyCaption` dentro de un regalo. El texto de bienvenida, las frases flotantes y el número de fotos repetidas se ajustan en `galaxy` dentro de `config.js`.

La portada muestra una cuenta regresiva hasta la fecha de `unlockAt` en `config.js`, alterna las frases de `countdownMessages` y cambia el deseo diario definido en `dailyWishes`. La fecha indica la hora de Ecuador (ECT, UTC−5). Tocar los regalos o algunos copos de nieve muestra un destello y una frase breve; si la música está activada, también suena una campanita. En el árbol hay copos interactivos que siguen la nevada. Los efectos flotantes respetan la opción de movimiento reducido. La primera ilustración del camino se precarga de inmediato y las siguientes imágenes se cargan discretamente en segundo plano; el audio se carga cuando se necesita.

En el árbol puedes marcar regalos con el corazón y filtrar tus favoritos; estos y el historial de regalos abiertos se conservan durante la sesión del navegador. Al abrir los veinte se activa una celebración y aparece un regalo secreto antes del mensaje final. Allí puedes copiar la dedicatoria o descargarla como una tarjeta PNG.

## Publicación

En GitHub: **Settings → General → Danger Zone → Change repository visibility → Public**, luego **Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save**. La dirección será `https://iriosd-pixel.github.io/Navidad-/`.

Después, clona `https://github.com/iriosd-pixel/Navidad-.git` desde VS Code. Cada vez que edites, usa **Control de código fuente → Confirmar → Sincronizar cambios**, o ejecuta `publicar.bat` desde la carpeta clonada en Windows. Guardar un archivo local no lo publica hasta subir los cambios.

Este repositorio es independiente del enlace `chatgpt.site`; GitHub Pages actualiza la dirección `github.io`. La música comienza al pulsar el botón, como exigen los navegadores.
