@echo off
setlocal
cd /d "%~dp0"
title Timfy - Deploy update
echo Updating the existing timfy-ent-pilot Worker...
echo Folder: %CD%
echo.
if not exist "wrangler.toml" goto missing
if not exist "worker\study-plan.mjs" goto missing
if not exist "worker\admin.mjs" goto missing
if not exist "public\class.js" goto missing
if not exist "worker\lesson-materials.mjs" goto missing
if not exist "public\lesson-pdf.mjs" goto missing
if not exist "public\pdf-font\DejaVuSans.ttf" goto missing
if not exist "public\pdf-font\metrics.json" goto missing
if not exist "public\lesson-pptx.mjs" goto missing
if not exist "public\lesson-theory.mjs" goto missing
if not exist "public\pptx-template\base.json" goto missing
if not exist "public\pptx-template\cover.png" goto missing
if not exist "public\pptx-template\body.png" goto missing
if not exist "public\pptx-template\metrics.json" goto missing
if not exist "worker\adaptive-cycle.mjs" goto missing
if not exist "public\adaptive-ui.mjs" goto missing
if not exist "worker\diagnostic.mjs" goto missing
if not exist "worker\parent-reports.mjs" goto missing
if not exist "worker\whatsapp.mjs" goto missing
if not exist "public\parent-ui.mjs" goto missing
where node >nul 2>&1
if errorlevel 1 goto nonode
where npx >nul 2>&1
if errorlevel 1 goto nonode
node --check worker/admin.mjs
if errorlevel 1 goto failed
node --check worker/study-plan.mjs
if errorlevel 1 goto failed
node --check worker/lesson-materials.mjs
if errorlevel 1 goto failed
node --check public/lesson-pdf.mjs
if errorlevel 1 goto failed
node --check public/lesson-pptx.mjs
if errorlevel 1 goto failed
node --check worker/adaptive-cycle.mjs
if errorlevel 1 goto failed
node --check public/adaptive-ui.mjs
if errorlevel 1 goto failed
node --check worker/diagnostic.mjs
if errorlevel 1 goto failed
node --check worker/parent-reports.mjs
if errorlevel 1 goto failed
node --check worker/whatsapp.mjs
if errorlevel 1 goto failed
node --check public/parent-ui.mjs
if errorlevel 1 goto failed
node --check public/class.js
if errorlevel 1 goto failed
echo.
call npx --yes wrangler@4 deploy
if errorlevel 1 goto failed
echo.
echo SUCCESS: Timfy deployed. Refresh the website with Ctrl+F5.
pause
exit /b 0
:missing
echo ERROR: Extract the entire ZIP into a folder before running this file.
pause
exit /b 1
:nonode
echo ERROR: Node.js and npx were not found. Use the same PC as before.
pause
exit /b 1
:failed
echo.
echo ERROR: Deployment did not finish. Send a screenshot of this window.
pause
exit /b 1
