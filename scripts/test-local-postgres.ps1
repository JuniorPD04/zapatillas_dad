param([string]$PostgresBin = 'C:/Program Files/PostgreSQL/18/bin')
$ErrorActionPreference = 'Stop'
$workspacePath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$clusterPath = Join-Path $workspacePath ('.tmp/pg-test-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $clusterPath -Force | Out-Null
& (Join-Path $PostgresBin 'initdb.exe') -D $clusterPath -U almacen_test_admin --auth=trust -E UTF8 --locale=C
if ($LASTEXITCODE -ne 0) { throw 'No se pudo inicializar PostgreSQL de prueba.' }
$serverStarted = $false
try {
  & (Join-Path $PostgresBin 'pg_ctl.exe') -D $clusterPath -l (Join-Path $clusterPath 'server.log') -o '-p 55432 -h 127.0.0.1' -w start
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar PostgreSQL de prueba.' }
  $serverStarted = $true
  & (Join-Path $PostgresBin 'createdb.exe') -h 127.0.0.1 -p 55432 -U almacen_test_admin almacen_disposable_test
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear la base desechable.' }
  $previousUrl = $env:TEST_DATABASE_URL
  $previousAllowance = $env:ALLOW_DISPOSABLE_DATABASE
  $env:TEST_DATABASE_URL = 'postgresql://almacen_test_admin@127.0.0.1:55432/almacen_disposable_test'
  $env:ALLOW_DISPOSABLE_DATABASE = 'yes'
  try {
    npm.cmd run test:concurrency
    if ($LASTEXITCODE -ne 0) { throw 'La prueba de concurrencia no pasó.' }
  } finally {
    $env:TEST_DATABASE_URL = $previousUrl
    $env:ALLOW_DISPOSABLE_DATABASE = $previousAllowance
  }
} finally {
  if ($serverStarted) { & (Join-Path $PostgresBin 'pg_ctl.exe') -D $clusterPath -m immediate -w stop }
}
