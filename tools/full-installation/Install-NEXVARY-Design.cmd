@echo off
setlocal
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.12.0 or newer and retry.
  if "%~1"=="" pause
  exit /b 1
)
node "%~dp0owner.mjs" install %*
set "NX_RESULT=%ERRORLEVEL%"
if not "%NX_RESULT%"=="0" if "%~1"=="" pause
exit /b %NX_RESULT%
