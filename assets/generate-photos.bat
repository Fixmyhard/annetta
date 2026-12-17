@echo off
cd /d "%~dp0"
node scripts\generate-photo-manifest.js
if errorlevel 1 pause
