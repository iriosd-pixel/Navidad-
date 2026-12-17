# Cómo ver la sorpresa antes de Navidad, solo en tu computadora

1. En VS Code, abre la carpeta del proyecto y pulsa **Go Live** (extensión Live Server). Si todavía no la tienes, instala la extensión **Live Server**.
2. En la dirección que se abre, agrega una de estas opciones después de `index.html`:

| Para probar | Dirección local de ejemplo |
| --- | --- |
| Desde el primer regalo | `http://127.0.0.1:5500/index.html?vista-previa=1` |
| El sendero de cinco regalos | `http://127.0.0.1:5500/index.html?vista-previa=1&etapa=camino` |
| La galaxia de recuerdos después del sendero | `http://127.0.0.1:5500/index.html?vista-previa=1&etapa=galaxia` |
| Los veinte regalos del árbol, aún cerrados | `http://127.0.0.1:5500/index.html?vista-previa=1&etapa=arbol` |
| Dedicatoria, corazón de fotos y última sorpresa | `http://127.0.0.1:5500/index.html?vista-previa=1&etapa=final` |

Si Live Server usa otro puerto, reemplaza `5500` por el número que aparece en tu navegador. La dirección debe comenzar por `localhost` o `127.0.0.1`.

El modo de prueba solo funciona en tu servidor local. En el enlace público de GitHub Pages, la cuenta regresiva sigue cerrada hasta el 25 de diciembre de 2026, hora de Ecuador. No necesitas editar la fecha ni subir cambios de prueba a GitHub.
