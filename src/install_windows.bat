@echo off
setlocal
echo === Bridge2AE v1.3 installer (Windows) ===
echo Close Photoshop, Illustrator and After Effects before installing.
echo Tip: right-click ^> "Run as administrator" to also install into Program Files.
echo.
set "SRC=%~dp0"
set "DEST=%APPDATA%\Adobe\CEP\extensions\Bridge2AE"
if exist "%DEST%" rmdir /S /Q "%DEST%"
xcopy "%SRC%Bridge2AE" "%DEST%\" /E /I /Y >nul
for %%v in (9 10 11 12 13 14) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo [1] Panel for Photoshop / Illustrator: %DEST%

rem --- After Effects: user scripts folder of every installed version ---
for /d %%d in ("%APPDATA%\Adobe\After Effects\2*") do (
  if not exist "%%d\Scripts\Startup" mkdir "%%d\Scripts\Startup"
  if not exist "%%d\Scripts\ScriptUI Panels" mkdir "%%d\Scripts\ScriptUI Panels"
  copy /Y "%SRC%AfterEffects\Bridge2AE_Listener.jsx" "%%d\Scripts\Startup\" >nul
  copy /Y "%SRC%AfterEffects\Bridge2AE Receiver.jsx" "%%d\Scripts\ScriptUI Panels\" >nul
  echo [2] After Effects user scripts: %%d\Scripts
)
rem --- After Effects: program folder (needs administrator, errors ignored) ---
for /d %%a in ("%ProgramFiles%\Adobe\Adobe After Effects *") do (
  copy /Y "%SRC%AfterEffects\Bridge2AE_Listener.jsx" "%%a\Support Files\Scripts\Startup\" >nul 2>&1 && echo [3] %%a\Support Files\Scripts\Startup
  copy /Y "%SRC%AfterEffects\Bridge2AE Receiver.jsx" "%%a\Support Files\Scripts\ScriptUI Panels\" >nul 2>&1
)
echo.
echo Done. Restart After Effects, then Photoshop / Illustrator.
echo AE: Window ^> Bridge2AE Receiver.jsx  (shows connection status)
echo PS: Window ^> Extensions (Legacy) ^> Bridge2AE     AI: Window ^> Extensions ^> Bridge2AE
pause
