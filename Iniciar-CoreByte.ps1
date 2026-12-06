$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeExe) {
    $nodeExe = Get-ChildItem -Path 'C:/laragon/bin/nodejs/*/node.exe' -ErrorAction SilentlyContinue | Select-Object -Last 1 -ExpandProperty FullName
}
if (-not $nodeExe) { throw 'Instala Node.js 20 o superior y vuelve a abrir PowerShell.' }
foreach ($part in @('backend','frontend')) {
    if (-not (Test-Path -LiteralPath (Join-Path $projectRoot "$part/.env"))) { throw "Configura $part/.env a partir de .env.example." }
    if (-not (Test-Path -LiteralPath (Join-Path $projectRoot "$part/node_modules"))) { throw "Ejecuta npm ci dentro de $part." }
}
$logRoot = Join-Path $projectRoot 'logs'
New-Item -ItemType Directory -Path $logRoot -Force | Out-Null
if (-not (Get-NetTCPConnection -State Listen -LocalPort 5000 -ErrorAction SilentlyContinue)) {
    Start-Process -FilePath $nodeExe -ArgumentList 'src/server.js' -WorkingDirectory (Join-Path $projectRoot 'backend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logRoot 'backend.out.log') -RedirectStandardError (Join-Path $logRoot 'backend.err.log')
}
if (-not (Get-NetTCPConnection -State Listen -LocalPort 5173 -ErrorAction SilentlyContinue)) {
    Start-Process -FilePath $nodeExe -ArgumentList 'node_modules/vite/bin/vite.js','--host','127.0.0.1','--strictPort' -WorkingDirectory (Join-Path $projectRoot 'frontend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logRoot 'frontend.out.log') -RedirectStandardError (Join-Path $logRoot 'frontend.err.log')
}
Write-Host 'Web: http://localhost:5173'
Write-Host 'Estado: http://localhost:5000/api/health'
Write-Host 'Dolibarr debe estar arrancado por separado. Consulta LEEME_PRIMERO.txt.'
