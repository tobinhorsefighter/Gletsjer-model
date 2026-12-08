param(
  [int]$Port = 8787
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add("http://localhost:$Port/")
$Listener.Start()

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".ico"  = "image/x-icon"
}

[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
[System.Net.ServicePointManager]::DefaultConnectionLimit = 16
$WbCache = @{}

Write-Host "GeoAtlas 3D (Interactieve Aardrijkskunde) draait op http://localhost:$Port/"
Write-Host "Druk op Ctrl+C om te stoppen."

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Request = $Context.Request
    $Response = $Context.Response

    $RelPath = $Request.Url.AbsolutePath.TrimStart('/')
    if ($RelPath.StartsWith("api/worldbank/") -or $RelPath.StartsWith("api/data360/")) {
      if ($RelPath.StartsWith("api/data360/")) {
        $SubPath = $Request.Url.PathAndQuery.Substring("/api/data360".Length)
        $WbUrl = "https://data360api.worldbank.org/data360$SubPath"
      } else {
        $WbSubPath = $Request.Url.PathAndQuery.Substring("/api/worldbank".Length)
        $WbUrl = "https://api.worldbank.org/v2$WbSubPath"
      }
      try {
        if ($WbCache.ContainsKey($WbUrl)) {
          $WbBytes = $WbCache[$WbUrl]
        } else {
          $HttpReq = [System.Net.HttpWebRequest]::Create($WbUrl)
          $HttpReq.Method = "GET"
          $HttpReq.Timeout = 10000
          $HttpReq.ReadWriteTimeout = 10000
          $HttpReq.UserAgent = "GeoAtlas3D-Edu/1.0"
          $HttpResp = $HttpReq.GetResponse()
          $Stream = $HttpResp.GetResponseStream()
          $Ms = New-Object System.IO.MemoryStream
          $Stream.CopyTo($Ms)
          $WbBytes = $Ms.ToArray()
          $Ms.Close()
          $Stream.Close()
          $HttpResp.Close()
          if ($WbBytes.Length -gt 20) { $WbCache[$WbUrl] = $WbBytes }
        }
        $Response.StatusCode = 200
        $Response.ContentType = "application/json; charset=utf-8"
        $Response.AddHeader("Access-Control-Allow-Origin", "*")
        $Response.AddHeader("Cache-Control", "public, max-age=600")
        $Response.ContentLength64 = $WbBytes.Length
        $Response.OutputStream.Write($WbBytes, 0, $WbBytes.Length)
      } catch {
        $Response.StatusCode = 502
        $ErrBuf = [System.Text.Encoding]::UTF8.GetBytes('{"error":"World Bank API timeout or unreachable"}')
        $Response.ContentType = "application/json; charset=utf-8"
        $Response.OutputStream.Write($ErrBuf, 0, $ErrBuf.Length)
      }
      $Response.Close()
      continue
    }

    if ([string]::IsNullOrEmpty($RelPath)) { $RelPath = "index.html" }
    $RelPath = [System.Uri]::UnescapeDataString($RelPath).Replace('/', [System.IO.Path]::DirectorySeparatorChar)
    $FullPath = [System.IO.Path]::GetFullPath((Join-Path $Root $RelPath))

    if (-not $FullPath.StartsWith($Root) -or -not (Test-Path $FullPath -PathType Leaf)) {
      $Response.StatusCode = 404
      $Buf = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $Response.OutputStream.Write($Buf, 0, $Buf.Length)
      $Response.Close()
      continue
    }

    $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
    $Response.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
    $Response.AddHeader("Cache-Control", "no-cache")
    $Bytes = [System.IO.File]::ReadAllBytes($FullPath)
    $Response.ContentLength64 = $Bytes.Length
    $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Response.Close()
  }
} finally {
  if ($Listener.IsListening) { $Listener.Stop() }
  $Listener.Close()
}
