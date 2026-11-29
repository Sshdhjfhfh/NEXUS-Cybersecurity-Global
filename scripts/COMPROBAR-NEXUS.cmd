@echo off
setlocal
cd /d "%~dp0"
if not exist "nexus-feria.exe" (
  echo Falta nexus-feria.exe. Extrae el paquete completo.
  pause
  exit /b 1
)
if not exist "evidencias" mkdir "evidencias"
echo Ejecutando peticiones y analisis reales sobre objetivos locales propios...
"nexus-feria.exe" -self-check -archive-dir "evidencias" > "evidencias\ultima-autocomprobacion.json"
if errorlevel 1 (
  echo FALLO: no presentar los resultados de este intento como verificados.
  pause
  exit /b 1
)
echo CORRECTO: ciclo ofensivo, defensivo, TLS y evaluacion de reglas comprobados.
echo Evidencias disponibles en la carpeta evidencias.
pause
