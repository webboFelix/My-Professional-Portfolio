$ErrorActionPreference = "Stop"

$template = @"
TURSO_DATABASE_URL: ""
TURSO_AUTH_TOKEN: ""
CLOUDINARY_CLOUD_NAME: ""
CLOUDINARY_API_KEY: ""
CLOUDINARY_API_SECRET: ""
CERTIFICATE_ADMIN_TOKEN: ""
RESEND_API_KEY: ""
"@

$secretsDirectory = Join-Path $PSScriptRoot "..\..\secrets"
New-Item -ItemType Directory -Force -Path $secretsDirectory | Out-Null
$plainTemplate = Join-Path $secretsDirectory "production.template.yaml"
$template | Set-Content -Encoding ascii $plainTemplate
Write-Host "Created secrets/production.template.yaml. Edit and encrypt it; never commit plaintext."
