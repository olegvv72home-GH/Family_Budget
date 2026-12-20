# Server for the static build of the "Family Budget" application (Windows 11)
# Requires only PowerShell built into Windows. No installation needed.
param([int]$Port = 8080)

$root = Join-Path $PSScriptRoot "dist"
if (-not (Test-Path $root)) { Write-Host "Folder not found: $root" -ForegroundColor Red; exit 1 }

$mime = @{
  ".html"="text/html; charset=utf-8"; ".js"="application/javascript"; ".css"="text/css"
  ".json"="application/json"; ".svg"="image/svg+xml"; ".png"="image/png"; ".ico"="image/x-icon"
  ".jpg"="image/jpeg"; ".woff"="font/woff"; ".woff2"="font/woff2"; ".map"="application/json"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Application available at: http://localhost:$Port" -ForegroundColor Green
Write-Host "To stop - Ctrl+C" -ForegroundColor Yellow
Start-Process "http://localhost:$Port"

while ($listener.IsListening) {
  try {
    $context = $listener.GetContext()
    $path = [System.Uri]::UnescapeDataString($context.Request.Url.AbsolutePath)
    if ($path -eq "/") { $path = "/index.html" }
    $file = Join-Path $root ($path -replace "/", "\")
    $full = [System.IO.Path]::GetFullPath($file)
    if ($full.StartsWith([System.IO.Path]::GetFullPath($root)) -and (Test-Path $full -PathType Leaf)) {
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $ext = [System.IO.Path]::GetExtension($full).ToLower()
      $context.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
      $context.Response.ContentLength64 = $bytes.Length
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      # SPA fallback -> index.html
      $bytes = [System.IO.File]::ReadAllBytes((Join-Path $root "index.html"))
      $context.Response.ContentType = "text/html; charset=utf-8"
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
    $context.Response.Close()
  } catch { break }
}
$listener.Stop()
