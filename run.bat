@echo off
rem Usage: run.bat [smoke|load] [extra JMeter options, e.g. -Jusers=5]
setlocal
cd /d "%~dp0"

set "profile=smoke"
set "extra="
rem First word is the profile, the rest goes to JMeter unchanged
for /f "tokens=1*" %%a in ("%*") do (
  set "profile=%%a"
  set "extra=%%b"
)

set "config=config\%profile%.properties"
if not exist "%config%" (
  echo Unknown profile '%profile%'. Use: run.bat smoke  or  run.bat load
  exit /b 2
)

for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set "stamp=%%t"
set "out=results\%profile%_%stamp%"
mkdir "%out%"

rem "<nul" stops jmeter.bat waiting for a key press if it hits an error
call jmeter -n -t test-plan\booking.jmx -q "%config%" -l "%out%\results.jtl" -j "%out%\jmeter.log" -e -o "%out%\report" %extra% <nul
if errorlevel 1 exit /b 1

echo Report: %out%\report\index.html
python scripts\check_results.py "%out%\results.jtl"
exit /b %errorlevel%
