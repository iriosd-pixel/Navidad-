@echo off
setlocal
cd /d "%~dp0"
git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 (
 echo Primero clona el repositorio en VS Code y ejecuta este archivo desde la carpeta clonada.
 pause
 exit /b 1
)
git add -- index.html styles.css app.js music.js config.js christmas-gate.js enhancements.js unlocked-extras.js last-surprise.js galaxy.js preview-local.js feature-suite.js vendor assets audios README.md NUEVAS_FUNCIONES.md VISTA_PREVIA_LOCAL.md .nojekyll publicar.bat
if errorlevel 1 goto fallo
git diff --cached --quiet
if not errorlevel 1 (
 echo No hay cambios pendientes.
 pause
 exit /b 0
)
git commit -m "Actualizar sorpresa navidena"
if errorlevel 1 goto fallo
git push origin main
if errorlevel 1 goto fallo
echo Los cambios se enviaron a GitHub Pages.
pause
exit /b 0
:fallo
echo Revisa el mensaje de Git, la conexion y el inicio de sesion.
pause
exit /b 1
