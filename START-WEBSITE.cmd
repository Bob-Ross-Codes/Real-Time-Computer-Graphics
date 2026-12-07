@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to run this local preview.
  echo Install the LTS version from https://nodejs.org/en/download
  echo Then close this window and double-click START-WEBSITE.cmd again.
  pause
  exit /b 1
)
echo Open http://127.0.0.1:4173 in your browser once the server starts.
echo Keep this window open while viewing the assignment.
echo Press Ctrl+C to stop the server.
echo.
node server.mjs
if errorlevel 1 (
  echo.
  echo The preview server could not start. If port 4173 is in use, close the other preview first.
  pause
)
