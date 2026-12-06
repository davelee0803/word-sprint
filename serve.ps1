param(
  [int]$Port = 8080
)

$ErrorActionPreference = "Stop"
$root = Join-Path $PSScriptRoot "demo-app"

if (-not (Test-Path $root)) {
  Write-Host "找不到 demo-app 資料夾：$root" -ForegroundColor Red
  exit 1
}

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".ico"  = "image/x-icon"
  ".webmanifest" = "application/manifest+json"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()

Write-Host ""
Write-Host "  單字衝刺站已啟動" -ForegroundColor Green
Write-Host "  http://localhost:$Port/" -ForegroundColor Cyan
Write-Host ""
Write-Host "  按 Ctrl+C 停止" -ForegroundColor DarkGray
Write-Host ""

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    $path = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
    if ($path -eq "/") { $path = "/index.html" }

    $relative = $path.TrimStart("/") -replace "/", "\"
    $file = Join-Path $root $relative

    try {
      $full = [System.IO.Path]::GetFullPath($file)
      $rootFull = [System.IO.Path]::GetFullPath($root)

      if (-not $full.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        $res.StatusCode = 403
        $body = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
      } elseif (Test-Path $full -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($full).ToLower()
        $res.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
        $res.Headers.Add("Cache-Control", "no-cache")
        $body = [System.IO.File]::ReadAllBytes($full)
      } else {
        $res.StatusCode = 404
        $res.ContentType = "text/html; charset=utf-8"
        $body = [System.Text.Encoding]::UTF8.GetBytes("<h1>404</h1><p>找不到 $path</p>")
      }
    } catch {
      $res.StatusCode = 500
      $body = [System.Text.Encoding]::UTF8.GetBytes("500 Server Error")
    }

    $res.ContentLength64 = $body.Length
    $res.OutputStream.Write($body, 0, $body.Length)
    $res.OutputStream.Close()
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
