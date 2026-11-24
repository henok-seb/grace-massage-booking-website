$env:PATH = "$env:LOCALAPPDATA\Programs\nodejs;$env:PATH"
Set-Location -Path $PSScriptRoot
Write-Host "Grace Touch Massage Server starting on http://localhost:3000 ..." -ForegroundColor Cyan
node src/server.js
