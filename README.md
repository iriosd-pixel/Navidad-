# Una Navidad contigo 🎄

Sitio navideño interactivo listo para GitHub Pages. Edita `config.js` para cambiar los mensajes e imágenes de los 20 regalos y los cinco del camino. Las fotos se guardan en `assets/`; cambia el campo `image` a una ruta como `assets/mi-foto-01.jpg`. Los estilos están en `styles.css` y las animaciones en `app.js`.

La portada muestra una cuenta regresiva hasta la fecha de `unlockAt` en `config.js` y alterna las frases de `countdownMessages`. La primera ilustración del camino se precarga para que esté lista al abrir el primer regalo; las fotos restantes y el audio se cargan cuando se necesitan. Al final, **Copiar dedicatoria** copia el mensaje y el enlace de la página.

## Publicación

En GitHub: **Settings → General → Danger Zone → Change repository visibility → Public**, luego **Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save**. La dirección será `https://iriosd-pixel.github.io/Navidad-/`.

Después, clona `https://github.com/iriosd-pixel/Navidad-.git` desde VS Code. Cada vez que edites, usa **Control de código fuente → Confirmar → Sincronizar cambios**, o ejecuta `publicar.bat` desde la carpeta clonada en Windows. Guardar un archivo local no lo publica hasta subir los cambios.

Este repositorio es independiente del enlace `chatgpt.site`; GitHub Pages actualiza la dirección `github.io`. La música comienza al pulsar el botón, como exigen los navegadores.
