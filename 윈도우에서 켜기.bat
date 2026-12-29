@echo off
rem Double-click to start. Close this window to stop.
chcp 65001 >nul
if not exist "%~dp0start.ps1" goto unzip
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
if errorlevel 1 pause
exit /b
:unzip
echo Unzip the whole folder first, then open this file again.
echo 압축을 모두 푼 다음, 풀린 폴더에서 이 파일을 다시 더블클릭해 주세요. & pause
