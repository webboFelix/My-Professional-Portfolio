param(
    [Parameter(Mandatory = $true)]
    [string]$PublicKey
)

$ErrorActionPreference = "Stop"
$source = Join-Path $PSScriptRoot "..\..\secrets\production.template.yaml"
$destination = Join-Path $PSScriptRoot "..\..\secrets\production.enc.yaml"

if (-not (Test-Path $source)) {
    throw "Missing secrets/production.template.yaml."
}

sops --encrypt --age $PublicKey $source | Set-Content -Encoding ascii $destination
Write-Host "Encrypted production secrets created without printing credential values."
