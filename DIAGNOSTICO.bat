@echo off
cd /d "%~dp0"
title Diagnostico Atelie 3D

echo === DIAGNOSTICO ===
echo.

echo [1] Carpeta actual:
echo %CD%
echo.

echo [2] Node.js:
where node
node -v
echo.

echo [3] Archivos en esta carpeta:
dir /b
echo.

echo [4] Carpeta public:
if exist "public" (
  echo OK - existe
  dir /b public
) else (
  echo FALTA la carpeta public
)
echo.

echo [5] Probando arrancar servidor (10 seg)...
start /b node server.js > server_log.txt 2>&1
timeout /t 5 /nobreak >nul
echo.
echo [6] Log del servidor:
type server_log.txt
echo.
taskkill /f /im node.exe >nul 2>&1

echo.
echo === FIN DIAGNOSTICO ===
echo Captura una foto de esta pantalla y compartila.
echo.
pause
