$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:8000/')
$listener.Start()

Write-Host 'Lokaler Server läuft auf http://localhost:8000'

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $path = $context.Request.Url.AbsolutePath

        if ([string]::IsNullOrWhiteSpace($path) -or $path -eq '/') {
            $path = '/index.html'
        }

        $file = $path.TrimStart('/')
        $fullPath = Join-Path $root $file

        if (-not (Test-Path $fullPath)) {
            $fullPath = Join-Path $root 'index.html'
        }

        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $extension = [System.IO.Path]::GetExtension($fullPath)

        $contentType = switch ($extension) {
            '.html' { 'text/html; charset=utf-8' }
            '.css' { 'text/css; charset=utf-8' }
            '.js' { 'application/javascript; charset=utf-8' }
            default { 'application/octet-stream' }
        }

        $context.Response.ContentType = $contentType
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        $context.Response.Close()
    }
}
finally {
    $listener.Stop()
    $listener.Close()
}
