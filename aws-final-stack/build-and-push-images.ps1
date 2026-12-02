param(
    [string]$DockerUser = "hugo454",
    [string]$Tag = "3.0"
)
$ErrorActionPreference = "Stop"
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"

Write-Host "================================================================="
Write-Host " 1/3 - BUILD & PUSH BACKEND 1 (Spring WebFlux) -> ${DockerUser}/agropacayales-backend1:${Tag}"
Write-Host "================================================================="
$jarFile = Get-ChildItem "e:\Nueva carpeta (8)\ASE251S4_T05-be\target\*.jar" | Where-Object { $_.Name -notmatch "original" } | Select-Object -First 1
if (-not $jarFile) {
    Push-Location "e:\Nueva carpeta (8)\ASE251S4_T05-be"
    mvn -DskipTests package -q
    if ($LASTEXITCODE -ne 0) { throw "Maven package failed" }
    Pop-Location
    $jarFile = Get-ChildItem "e:\Nueva carpeta (8)\ASE251S4_T05-be\target\*.jar" | Where-Object { $_.Name -notmatch "original" } | Select-Object -First 1
}
$beStage = "e:\Nueva carpeta (8)\aws-final-stack\_be1_docker_ctx"
if (Test-Path $beStage) { Remove-Item -Recurse -Force $beStage }
New-Item -ItemType Directory -Path $beStage | Out-Null
Copy-Item -Force $jarFile.FullName "$beStage\app.jar"
Set-Content -Path "$beStage\Dockerfile" -Encoding UTF8 -Value @"
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY app.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
"@
Push-Location $beStage
docker build -t "${DockerUser}/agropacayales-backend1:${Tag}" -t "${DockerUser}/agropacayales-backend1:latest" .
if ($LASTEXITCODE -ne 0) { throw "Docker build backend1 failed" }
docker push "${DockerUser}/agropacayales-backend1:${Tag}"
if ($LASTEXITCODE -ne 0) { throw "Docker push backend1:${Tag} failed" }
docker push "${DockerUser}/agropacayales-backend1:latest"
Pop-Location
Remove-Item -Recurse -Force $beStage

Write-Host "`n================================================================="
Write-Host " 2/3 - BUILD & PUSH BACKEND 2 (Flask Analitico) -> ${DockerUser}/agropacayales-backend-analitico:${Tag}"
Write-Host "================================================================="
Push-Location "e:\Nueva carpeta (8)\ASE251S4_T05_ba"
docker build -t "${DockerUser}/agropacayales-backend-analitico:${Tag}" -t "${DockerUser}/agropacayales-backend-analitico:latest" .
if ($LASTEXITCODE -ne 0) { throw "Docker build backend-analitico failed" }
docker push "${DockerUser}/agropacayales-backend-analitico:${Tag}"
if ($LASTEXITCODE -ne 0) { throw "Docker push backend-analitico:${Tag} failed" }
docker push "${DockerUser}/agropacayales-backend-analitico:latest"
Pop-Location

Write-Host "`n================================================================="
Write-Host " 3/3 - BUILD & PUSH FRONTEND (React + Vite + Nginx K8s) -> ${DockerUser}/agropacayales-frontend:${Tag}"
Write-Host "================================================================="
Push-Location "e:\Nueva carpeta (8)\ASE251S4_T05-fe"
$env:VITE_API_URL = "/api"
$env:VITE_ANALYTICS_URL = "/api/v1/analytics"
$env:VITE_BASE_PATH = "/"
npm run build
if ($LASTEXITCODE -ne 0) { throw "Frontend npm run build failed" }
Pop-Location

# Staging rapido para construir imagen Nginx en 3 segundos
$feStage = "e:\Nueva carpeta (8)\aws-final-stack\_fe_docker_ctx"
if (Test-Path $feStage) { Remove-Item -Recurse -Force $feStage }
New-Item -ItemType Directory -Path "$feStage\dist" | Out-Null
Copy-Item -Recurse -Force "e:\Nueva carpeta (8)\ASE251S4_T05-fe\dist\*" "$feStage\dist\"
Copy-Item -Force "e:\Nueva carpeta (8)\aws-final-stack\nginx.k8s.conf" "$feStage\nginx.conf"
Set-Content -Path "$feStage\Dockerfile" -Encoding UTF8 -Value @"
FROM nginx:alpine
COPY dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
"@

Push-Location $feStage
docker build -t "${DockerUser}/agropacayales-frontend:${Tag}" -t "${DockerUser}/agropacayales-frontend:latest" .
if ($LASTEXITCODE -ne 0) { throw "Docker build frontend failed" }
docker push "${DockerUser}/agropacayales-frontend:${Tag}"
if ($LASTEXITCODE -ne 0) { throw "Docker push frontend:${Tag} failed" }
docker push "${DockerUser}/agropacayales-frontend:latest"
Pop-Location
Remove-Item -Recurse -Force $feStage

Write-Host "`n================================================================="
Write-Host " [LISTO] 3 IMAGENES :${Tag} SUBIDAS A DOCKER HUB (${DockerUser})!"
Write-Host "  - ${DockerUser}/agropacayales-backend1:${Tag}"
Write-Host "  - ${DockerUser}/agropacayales-backend-analitico:${Tag}"
Write-Host "  - ${DockerUser}/agropacayales-frontend:${Tag}"
Write-Host "================================================================="
