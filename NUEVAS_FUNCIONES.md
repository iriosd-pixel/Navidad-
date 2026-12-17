# Funciones desbloqueadas para Navidad

La portada y la cuenta regresiva no se modifican. Las funciones de este documento solo se usan cuando `NAVIDAD_GATE.locked` es `false`.

## Datos editables en `config.js`

Cada uno de los 20 objetos de `gifts` ahora tiene:

```js
{
  "title": "Mi lugar favorito",
  "message": "...",
  "image": "assets/foto-01.webp",
  "tipoApertura": "normal", // normal, escarcha o mantener
  "fecha": "",            // Ejemplo: 2026-09-15
  "lugar": "",            // Ejemplo: Nuestro primer paseo
  "fechaTexto": ""        // Opcional si la fecha exacta no se recuerda
}
```

Los recuerdos aportados ya tienen sus fechas conocidas; los demás no tienen una fecha inventada. La línea del tiempo muestra el orden de los regalos cuando no hay fecha y usa `fechaTexto` para indicar lo que falta por recordar.

```js
"ornamentIcons": ["⭐", "❤️", "❄️", "🔔", "🎀"],
"starWishes": ["Si pudiera pedirle algo a cada estrella, sería más momentos contigo."],
"jarVouchers": ["Un abrazo largo cuando más lo necesites"],
"constellation": { "initials": "I ♡ T", "title": "Nuestra constelación" },
"timeCapsule": { "openAt": "2027-12-25T00:00:00-05:00", "title": "Para la próxima Navidad" }
```

## Dónde está cada parte

- `index.html`: botones, lienzo de adornos y diálogos después de las pantallas existentes. Incluye el nuevo archivo al final de los scripts.
- `styles.css`: estilos de `ornamentCanvas`, escarcha, frasco, constelación, cápsula y disposición móvil al final del archivo.
- `unlocked-extras.js`: interacciones nuevas, almacenamiento y descargas. No hay `script.js` en este proyecto.
- `app.js`: tres puntos de conexión: apertura de tipo `mantener`, aviso al mostrar la foto y brillo de luces con música. Expone el estado de la escena y vista del árbol al módulo.
- `music.js`: `AnalyserNode` para luces sincronizadas y una nota suave bajo demanda al tocar el árbol.

Los adornos y vales favoritos se guardan en `localStorage`. La carta sellada también; el audio se guarda en IndexedDB. Esta información queda **solo en el navegador y dispositivo donde se creó**. Borrar datos del sitio o cambiar de dispositivo puede eliminarla. Se necesita HTTPS para solicitar el micrófono, y siempre hay opción de carta escrita.

Para publicar una edición desde VS Code: guarda archivos, haz commit y envía a `main`; GitHub Pages actualizará el sitio. Para actualizar tu copia cuando otra persona editó GitHub, usa **Sincronizar cambios** o `git pull origin main` antes de editar.
