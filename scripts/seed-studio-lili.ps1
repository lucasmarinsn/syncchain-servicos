# SyncChain Serviços — seed Studio Lili Bartz (manicure solo)
param(
  [string]$Email = "",
  [string]$Slug = "studio-lili-bartz"
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

if (-not (Test-Path ".env")) {
  Write-Host "ERRO: .env nao encontrado. Copie .env.example e preencha Supabase." -ForegroundColor Red
  exit 1
}

Push-Location scripts
if (-not (Test-Path "node_modules\pg")) {
  Write-Host "Instalando deps do scripts (pg)..."
  npm install --silent
}
Pop-Location

$argsList = @()
if ($Email) { $argsList += "--email=$Email" }
if ($Slug) { $argsList += "--slug=$Slug" }

Write-Host "Rodando seed Studio Lili Bartz..."
node scripts/seed-studio-lili.js @argsList
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "OK. Abra http://localhost:3000/book/$Slug"
Write-Host "Roteiro: ..\aps\syncchain\servicos\ROTEIRO_DEMO_MANICURE.md"
