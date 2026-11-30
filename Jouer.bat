@echo off
rem Clean Island : double-clique sur ce fichier pour jouer (Windows).
chcp 65001 >nul
cd /d "%~dp0"
title Clean Island
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js nest pas installe sur ce PC.
  echo   Telecharge la version LTS sur https://nodejs.org puis relance ce fichier.
  echo.
  pause
  exit /b 1
)
if not exist "node_modules\three\build\three.module.js" (
  echo   Premiere fois : installation des fichiers du jeu...
  call npm install --omit=dev --no-audit --no-fund
)
node tools\serveur.mjs
pause
