# Construye y sube las 4 imagenes. Requisito: docker login -u anafelixmendoza21
param([string]$DockerUser = 'anafelixmendoza21', [string]$Tag = '4.0', [switch]$SoloSubir)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot)
try {
    $p = "$DockerUser/agropacayales"
    $builds = [ordered]@{
        "$p-backend:$Tag"           = @('ASE251S4_T05-be')
        "$p-backend-analitico:$Tag" = @('ASE251S4_T05_ba')
        "$p-frontend:$Tag"          = @('-f', 'aws-levantamiento/docker/frontend.Dockerfile', '--build-context', 'conf=aws-levantamiento/docker', 'ASE251S4_T05-fe')
        "$p-db-init:$Tag"           = @('aws-levantamiento/db-init')
    }
    foreach ($image in $builds.Keys) {
        if (-not $SoloSubir) {
            docker build --platform linux/amd64 -t $image @($builds[$image])
            if ($LASTEXITCODE) { throw "Fallo el build de $image" }
        }
        docker push $image
        if ($LASTEXITCODE) { throw "Fallo el push de $image. Ejecuta: docker login -u $DockerUser" }
    }
    Write-Host "LISTO: 4 imagenes en https://hub.docker.com/u/$DockerUser" -ForegroundColor Green
} finally { Pop-Location }
