@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 start.py
) else (
  python start.py
)
if errorlevel 1 (
  echo Lokaler Server nicht verfuegbar. Starte die Offline-Version.
  start "" "%~dp0index.html"
)
