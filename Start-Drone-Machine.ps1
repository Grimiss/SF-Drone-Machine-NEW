$ErrorActionPreference = 'Stop'
$rootPath = [System.IO.Path]::GetFullPath($PSScriptRoot)
$portNumber = 8766
$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $portNumber)
try { $listener.Start() } catch { Write-Host "Cannot start local server on port $portNumber. Close another test copy and try again."; exit 1 }
Write-Host 'DRONE MACHINE DM-1649 RC196B-FXP10 - FX LAB GRAPHITE RACK'
Write-Host "http://127.0.0.1:$portNumber/"
Write-Host 'Keep this window open. Close it to stop the test server.'
Start-Process "http://127.0.0.1:$portNumber/"
$mimeTypes = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.svg'='image/svg+xml';'.png'='image/png';'.jpg'='image/jpeg';'.jpeg'='image/jpeg';'.wav'='audio/wav';'.mp4'='video/mp4';'.json'='application/json';'.ttf'='font/ttf';'.otf'='font/otf';'.woff2'='font/woff2';'.txt'='text/plain; charset=utf-8'}
try {
 while ($true) {
  $clientConnection = $listener.AcceptTcpClient()
  try {
   $clientConnection.ReceiveTimeout = 3000
   $stream = $clientConnection.GetStream()
   $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
   $firstLine = $reader.ReadLine()
   if ([string]::IsNullOrWhiteSpace($firstLine)) { continue }
   while ($null -ne ($headerLine = $reader.ReadLine()) -and $headerLine -ne '') {}
   $parts = $firstLine.Split(' ')
   $method = $parts[0]
   if ($method -ne 'GET' -and $method -ne 'HEAD') { continue }
   $relativePath = [System.Uri]::UnescapeDataString(($parts[1] -split '\?')[0]).TrimStart('/')
   if ($relativePath -eq '') { $relativePath = 'index.html' }
   $filePath = [System.IO.Path]::GetFullPath((Join-Path $rootPath $relativePath))
   $insideRoot = $filePath.StartsWith($rootPath + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)
   if (-not $insideRoot) { $statusText = '403 Forbidden'; $payload = [System.Text.Encoding]::UTF8.GetBytes('Forbidden'); $contentType = 'text/plain' }
   elseif (-not [System.IO.File]::Exists($filePath)) { $statusText = '404 Not Found'; $payload = [System.Text.Encoding]::UTF8.GetBytes('Not found'); $contentType = 'text/plain' }
   else { $statusText = '200 OK'; $payload = [System.IO.File]::ReadAllBytes($filePath); $extension = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant(); $contentType = $mimeTypes[$extension]; if (-not $contentType) { $contentType = 'application/octet-stream' } }
   $responseHeader = "HTTP/1.1 $statusText`r`nContent-Type: $contentType`r`nContent-Length: $($payload.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
   $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($responseHeader)
   $stream.Write($headerBytes,0,$headerBytes.Length)
   if ($method -eq 'GET') { $stream.Write($payload,0,$payload.Length) }
   $stream.Flush()
  } catch { Write-Verbose $_.Exception.Message }
  finally { $clientConnection.Close() }
 }
} finally { $listener.Stop() }
