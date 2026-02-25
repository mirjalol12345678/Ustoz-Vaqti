@echo off
setlocal
cd /d "%~dp0"

set "ADMIN_URL=http://127.0.0.1:8787/admin"
set "LAN_IP="
for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 ^| Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' } ^| Select-Object -First 1 -ExpandProperty IPAddress)"`) do set "LAN_IP=%%i"

echo [Ustoz] Backend ishga tushirilmoqda...
start "Ustoz Backend" cmd /k "cd /d %~dp0 && node backend\server.js"

timeout /t 2 >nul
call :open_as_app "%ADMIN_URL%"
if errorlevel 1 (
  echo [Ustoz] Edge/Chrome topilmadi. URL: %ADMIN_URL%
)

echo.
echo [Ustoz] Admin app mode ochildi.
if defined LAN_IP (
  echo [Ustoz] Telefon uchun health: http://%LAN_IP%:8787/health
) else (
  echo [Ustoz] Telefon uchun health: http://<PC-IP>:8787/health
)
echo.
pause
exit /b 0

:open_as_app
set "URL=%~1"

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --new-window --app=%URL%
  exit /b 0
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --new-window --app=%URL%
  exit /b 0
)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --new-window --app=%URL%
  exit /b 0
)
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
  start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --new-window --app=%URL%
  exit /b 0
)

exit /b 1
