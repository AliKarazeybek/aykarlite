param(
  [string]$SourceDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
  [string]$OutDir = ''
)

$ErrorActionPreference = 'Stop'
if (-not $OutDir) { $OutDir = Join-Path $SourceDir 'dist' }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$pkg = Get-Content (Join-Path $SourceDir 'package.json') -Raw | ConvertFrom-Json
$version = [string]$pkg.version
if (-not $version) { throw 'package.json version missing' }

if (-not (Test-Path (Join-Path $SourceDir 'node_modules\express'))) {
  Write-Host 'Installing npm dependencies...'
  & npm ci --prefix $SourceDir
  if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
}

$nodeCmd = Get-Command node -ErrorAction Stop
$nodeExe = $nodeCmd.Source
$nodeDir = Split-Path $nodeExe
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { throw "C# compiler not found: $csc" }

$stage = Join-Path ([IO.Path]::GetTempPath()) ("aykarlite-stage-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $stage | Out-Null
Write-Host "Staging $SourceDir"
& robocopy $SourceDir $stage /E /NFL /NDL /NJH /NJS /nc /ns /np `
  /XD node_modules .git dist installer backups .github `
  /XF *.db *.db-wal *.db-shm *.bak app_icon_custom.ico | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed: $LASTEXITCODE" }

Write-Host 'Copying node_modules...'
& robocopy (Join-Path $SourceDir 'node_modules') (Join-Path $stage 'node_modules') /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if ($LASTEXITCODE -ge 8) { throw "node_modules copy failed: $LASTEXITCODE" }

New-Item -ItemType Directory -Force -Path (Join-Path $stage 'runtime') | Out-Null
Copy-Item $nodeExe (Join-Path $stage 'runtime\node.exe') -Force
$license = Join-Path $nodeDir 'LICENSE'
if (Test-Path $license) { Copy-Item $license (Join-Path $stage 'runtime\LICENSE') -Force }
Copy-Item (Join-Path $PSScriptRoot 'uninstall.ps1') (Join-Path $stage 'uninstall.ps1') -Force
Set-Content -Path (Join-Path $stage 'version.txt') -Value $version -Encoding ascii

$zip = Join-Path $OutDir 'payload.zip'
if (Test-Path $zip) { Remove-Item $zip -Force }
Write-Host 'Packing payload...'
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip, [System.IO.Compression.CompressionLevel]::Optimal, $false)

$stub = Join-Path $OutDir 'AykarLite_Setup.stub.exe'
$icon = Join-Path $SourceDir 'app_icon_aykar.ico'
$cscArgs = @('/nologo', '/target:winexe', '/optimize+', '/r:System.Windows.Forms.dll', '/r:System.IO.Compression.FileSystem.dll', '/r:Microsoft.CSharp.dll')
if (Test-Path $icon) { $cscArgs += "/win32icon:$icon" }
$cscArgs += "/out:$stub"
$cscArgs += (Join-Path $PSScriptRoot 'AykarSetup.cs')
& $csc @cscArgs
if ($LASTEXITCODE -ne 0) { throw 'Installer compile failed' }

$outExe = Join-Path $OutDir 'AykarLite_Setup.exe'
if (Test-Path $outExe) { Remove-Item $outExe -Force }
$out = [IO.File]::Open($outExe, [IO.FileMode]::CreateNew)
try {
  $stubBytes = [IO.File]::ReadAllBytes($stub)
  $out.Write($stubBytes, 0, $stubBytes.Length)
  $zipStream = [IO.File]::OpenRead($zip)
  try { $zipStream.CopyTo($out) } finally { $zipStream.Dispose() }
  $len = [BitConverter]::GetBytes([int64](Get-Item $zip).Length)
  $magic = [Text.Encoding]::ASCII.GetBytes('AYKRPKG1')
  $out.Write($len, 0, 8)
  $out.Write($magic, 0, 8)
} finally { $out.Dispose() }

Remove-Item $stub -Force -ErrorAction SilentlyContinue
Remove-Item $zip -Force -ErrorAction SilentlyContinue
Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
Write-Host ("BUILT {0} ({1:N1} MB)" -f $outExe, ((Get-Item $outExe).Length / 1MB))
