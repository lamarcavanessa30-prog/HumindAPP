@echo off
setlocal
cd /d "%~dp0"
echo HuMind - pilot cloud: 5 casi sintetici, modello gratuito, nessuna ricarica.
echo Chiave dedicata QA: non verra salvata e non verra mostrata.
echo Continua soltanto se il tuo account non ha spese o ricariche abilitate.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js non trovato. Serve Node 24.
  pause
  exit /b 1
)
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; if((Read-Host 'Scrivi SI per confermare il piano gratuito') -ne 'SI'){exit 1}; $s=Read-Host 'Incolla la chiave OpenRouter QA' -AsSecureString; $b=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s); try { $env:HUMIND_QA_OPENROUTER_KEY=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($b); $p='pilot-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+([Guid]::NewGuid().ToString('N').Substring(0,6)); & node --experimental-transform-types scripts/qa-generative-cloud.mjs --synthetic-only --free-only-confirmed --output $p; $c=$LASTEXITCODE; if($c -eq 0){Write-Host ('Risultati: '+$p+'.report.json')}; exit $c } finally { Remove-Item Env:HUMIND_QA_OPENROUTER_KEY -ErrorAction SilentlyContinue; [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b); $s.Dispose() }"
echo.
pause
