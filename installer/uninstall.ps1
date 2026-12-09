$ErrorActionPreference = 'Continue'
$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {
  $_.CommandLine -and $_.CommandLine.ToLower().Contains($AppDir.ToLower())
} | ForEach-Object {
  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Milliseconds 500

$ws = New-Object -ComObject WScript.Shell
foreach ($folder in @(
  [Environment]::GetFolderPath('Desktop'),
  [Environment]::GetFolderPath('Startup')
)) {
  if (-not $folder) { continue }
  Get-ChildItem -LiteralPath $folder -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object {
    $shortcut = $ws.CreateShortcut($_.FullName)
    if ([string]$shortcut.WorkingDirectory -eq $AppDir) {
      Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue
    }
  }
}

Get-ChildItem -LiteralPath $AppDir -Force -ErrorAction SilentlyContinue | Where-Object {
  $name = $_.Name
  $keep = $name -eq 'aykarlite.db' -or $name -eq 'turco_store.db' -or $name -eq 'backups' -or $name -eq 'uninstall.ps1' -or $name -like '*.db-wal' -or $name -like '*.db-shm' -or $name -like '*.bak'
  -not $keep
} | ForEach-Object {
  Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction SilentlyContinue
}

Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\AykarLite' -Recurse -Force -ErrorAction SilentlyContinue
Write-Output "UNINSTALLED $AppDir"
