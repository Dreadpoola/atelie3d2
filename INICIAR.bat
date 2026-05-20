@echo off
cd /d "%~dp0"
title Atelie 3D

echo.
echo  ==========================================
echo   Atelie 3D - Iniciando...
echo  ==========================================
echo.

echo Iniciando servidor...
start "" "http://localhost:3000"
node server.js

echo.
pause
