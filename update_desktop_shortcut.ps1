param(
  [string]$StoreName = 'AykarLite',
  [string]$IconPath = '',
  [string]$AppDir = '',
  [string]$NodeExe = ''
)

$ErrorActionPreference = 'Stop'
if (-not $AppDir) { throw 'AppDir is required' }
if (-not $IconPath) { throw 'IconPath is required' }

$clean = ($StoreName -replace '[\\/:*?"<>|]', '').Trim()
if (-not $clean) { $clean = 'AykarLite' }
if ($clean.Length -gt 80) { $clean = $clean.Substring(0, 80) }

$ws = New-Object -ComObject WScript.Shell
$desk = [Environment]::GetFolderPath('Desktop')
$appDirNorm = [System.IO.Path]::GetFullPath($AppDir).TrimEnd('\')
$foundLinks = New-Object System.Collections.Generic.List[string]
Get-ChildItem -LiteralPath $desk -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object {
  try {
    $s = $ws.CreateShortcut($_.FullName)
    $wd = [string]$s.WorkingDirectory
    $argLine = [string]$s.Arguments
    $target = [string]$s.TargetPath
    $wdNorm = ''
    if ($wd) {
      try { $wdNorm = [System.IO.Path]::GetFullPath($wd).TrimEnd('\') } catch { $wdNorm = $wd.TrimEnd('\') }
    }
    $pointsHere = ($wdNorm -and ($wdNorm -ieq $appDirNorm)) -or
      ($argLine -and ($argLine -like "*$AppDir*")) -or
      ($argLine -match 'launch-app\.js') -or
      ($target -and ($target -like "*AykarLite*") -and ($argLine -like "*$AppDir*"))
    # Also catch Electron shortcuts: target is electron/.exe and args quote AppDir
    if (-not $pointsHere -and $argLine -and ($argLine -like "*`"*$appDirNorm*`"*" -or $argLine -like "*$appDirNorm*")) {
      $pointsHere = $true
    }
    if ($pointsHere) { $foundLinks.Add($_.FullName) }
  } catch {}
}
# Also remove known stale branding aliases that may no longer point correctly
foreach ($stale in @('AykarLite.lnk', 'TURCO.lnk', 'TURCOMULTILINK.lnk', 'Turco Showroom.lnk', 'Turco Multilink Showroom.lnk')) {
  $p = Join-Path $desk $stale
  if ((Test-Path -LiteralPath $p) -and -not $foundLinks.Contains($p) -and ($stale -ne ($clean + '.lnk'))) {
    try { Remove-Item -LiteralPath $p -Force -ErrorAction SilentlyContinue } catch {}
  }
}

$newPath = Join-Path $desk ($clean + '.lnk')
$src = $null
if ($foundLinks.Count -gt 0) { $src = $foundLinks[0] }

$lnk = $ws.CreateShortcut($newPath)
if ($src) {
  $old = $ws.CreateShortcut($src)
  $lnk.TargetPath = $old.TargetPath
  $lnk.Arguments = $old.Arguments
  $lnk.WorkingDirectory = $old.WorkingDirectory
  $lnk.WindowStyle = $old.WindowStyle
} else {
  $lnk.TargetPath = $NodeExe
  $lnk.Arguments = 'launch-app.js'
  $lnk.WorkingDirectory = $AppDir
  $lnk.WindowStyle = 7
}
$lnk.IconLocation = ($IconPath + ',0')
$lnk.Description = $clean
$lnk.Save()

foreach ($p in $foundLinks) {
  if ($p -ne $newPath -and (Test-Path -LiteralPath $p)) {
    Remove-Item -LiteralPath $p -Force
  }
}

$startup = [Environment]::GetFolderPath('Startup')
$serverLnk = Join-Path $startup 'AykarLite_Server.lnk'
if (Test-Path -LiteralPath $serverLnk) {
  $srv = $ws.CreateShortcut($serverLnk)
  if ([string]$srv.WorkingDirectory -eq $AppDir) {
    $srv.IconLocation = ($IconPath + ',0')
    $srv.Save()
  }
}

Add-Type -Namespace AykarWin -Name Native -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("shell32.dll")]
public static extern void SHChangeNotify(int wEventId, uint uFlags, System.IntPtr dwItem1, System.IntPtr dwItem2);
'@
[AykarWin.Native]::SHChangeNotify(0x8000000, 0x1000, [IntPtr]::Zero, [IntPtr]::Zero)
Write-Output "SHORTCUT $newPath"
