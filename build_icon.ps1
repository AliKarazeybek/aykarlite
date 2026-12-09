param(
  [ValidateSet('Default', 'Letter', 'Image')]
  [string]$Mode = 'Default',
  [string]$Text = 'A',
  [string]$SourcePng = '',
  [string]$OutIco = ''
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function New-RoundedPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function New-Canvas {
  $size = 256
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::Transparent)
  return @{ Bitmap = $bmp; Graphics = $g; Size = $size }
}

function New-MasterBitmap {
  if ($Mode -eq 'Letter') {
    $canvas = New-Canvas
    $g = $canvas.Graphics
    $badge = New-RoundedPath 12 12 232 232 48
    $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)), $badge)
    $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(203, 213, 225)), 10
    $g.DrawPath($pen, $badge)
    $pen.Dispose()
    $label = ([string]$Text).Trim()
    if (-not $label) { $label = 'A' }
    $fontSize = 150
    if ($label.Length -eq 2) { $fontSize = 115 }
    elseif ($label.Length -le 4) { $fontSize = 76 }
    elseif ($label.Length -le 6) { $fontSize = 58 }
    else { $fontSize = 42 }
    $font = $null
    $measured = 9999
    while ($fontSize -gt 24) {
      if ($font) { $font.Dispose() }
      $font = New-Object System.Drawing.Font 'Segoe UI', $fontSize, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
      $measured = $g.MeasureString($label, $font).Width
      if ($measured -le 206) { break }
      $fontSize -= 4
    }
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Center
    $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
    $rect = New-Object System.Drawing.RectangleF 16, 24, 224, 160
    $g.DrawString($label, $font, (New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(15, 23, 42))), $rect, $fmt)
    $bar = New-RoundedPath 78 194 100 16 8
    $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(245, 158, 11))), $bar)
    $font.Dispose()
    $fmt.Dispose()
    $g.Dispose()
    return $canvas.Bitmap
  }

  $src = [System.Drawing.Image]::FromFile($SourcePng)
  try {
    $canvas = New-Canvas
    $g = $canvas.Graphics
    $scale = [Math]::Min(256 / $src.Width, 256 / $src.Height)
    $w = [single]($src.Width * $scale)
    $h = [single]($src.Height * $scale)
    $x = [single]((256 - $w) / 2)
    $y = [single]((256 - $h) / 2)
    $g.DrawImage($src, $x, $y, $w, $h)
    $g.Dispose()
    return $canvas.Bitmap
  } finally {
    $src.Dispose()
  }
}

function Resize-Bitmap($src, [int]$size) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($src, 0, 0, $size, $size)
  $g.Dispose()
  return $bmp
}

function Save-PngIco($maps, [string]$dest) {
  $pngs = New-Object System.Collections.Generic.List[byte[]]
  foreach ($bmp in $maps) {
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngs.Add($ms.ToArray())
    $ms.Dispose()
  }
  $count = $pngs.Count
  $out = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter $out
  $bw.Write([uint16]0)
  $bw.Write([uint16]1)
  $bw.Write([uint16]$count)
  $offset = 6 + (16 * $count)
  for ($i = 0; $i -lt $count; $i++) {
    $side = $maps[$i].Width
    $dim = if ($side -ge 256) { [byte]0 } else { [byte]$side }
    $bw.Write($dim)
    $bw.Write($dim)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]32)
    $bw.Write([uint32]$pngs[$i].Length)
    $bw.Write([uint32]$offset)
    $offset += $pngs[$i].Length
  }
  foreach ($png in $pngs) { $bw.Write($png) }
  $bw.Flush()
  [System.IO.File]::WriteAllBytes($dest, $out.ToArray())
  $bw.Dispose()
  $out.Dispose()
}

if (-not $OutIco) { throw 'OutIco is required' }
$master = New-MasterBitmap
$maps = @(
  (Resize-Bitmap $master 16),
  (Resize-Bitmap $master 32),
  (Resize-Bitmap $master 48),
  $master
)
Save-PngIco $maps $OutIco
foreach ($m in $maps) { $m.Dispose() }
Write-Output "WROTE $OutIco"
