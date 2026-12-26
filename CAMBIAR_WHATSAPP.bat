@echo off
title Cambiar Cuenta de WhatsApp
cd /d "%~dp0"
echo Cerrando sesion anterior de WhatsApp...
if exist "auth_info" (
  rmdir /s /q "auth_info"
)
mkdir "auth_info"
echo.
echo Listo! Ahora se abrira el bot para que escanees el QR con tu nuevo WhatsApp.
echo.
set "PATH=C:\Program Files\nodejs;%PATH%"
node index.js
echo.
pause
