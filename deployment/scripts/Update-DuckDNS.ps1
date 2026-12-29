$ErrorActionPreference = "Stop"

param(
    [Parameter(Mandatory = $true)]
    [string]$Domain,

    [Parameter(Mandatory = $true)]
    [string]$TokenFile
)

if ($Domain -match '\.') {
    throw "Use the DuckDNS subdomain name only, for example 'myportfolio'."
}
if (-not (Test-Path $TokenFile)) {
    throw "DuckDNS token file is unavailable."
}

$token = (Get-Content -Raw $TokenFile).Trim()
if (-not $token) {
    throw "DuckDNS token file is empty."
}

$config = @"
url = "https://www.duckdns.org/update?domains=$Domain&verbose=true"
@"
$config += "`n"
$config += 'data = "token=' + $token + '"'

$config | curl.exe --fail --silent --show-error --config -
