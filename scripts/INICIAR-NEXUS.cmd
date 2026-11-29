@echo off
setlocal
cd /d "%~dp0"
if not exist "nexus-feria.exe" (
  echo Falta nexus-feria.exe. Extrae el paquete completo antes de iniciar.
  pause
  exit /b 1
)
echo NEXUS_REAL - Demostracion ofensiva y defensiva local
echo Abre http://127.0.0.1:8795 cuando aparezca el mensaje del servidor.
echo Manten esta ventana abierta. Ctrl+C detiene la demostracion.
"nexus-feria.exe" -archive-dir "evidencias"
if errorlevel 1 (
  echo No se pudo iniciar. Si ya hay una consola abierta, utiliza esa ventana.
  echo Si el puerto esta ocupado por otro programa, consulta al responsable.
  pause
  exit /b 1
)
