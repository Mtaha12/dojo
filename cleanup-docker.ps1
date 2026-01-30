# Docker Cleanup Script (Preserves Neo4j)
Write-Host "🧹 Starting Docker cleanup (preserving Neo4j)..." -ForegroundColor Cyan
Write-Host ""

# Show current disk usage
Write-Host "📊 Current Docker disk usage:" -ForegroundColor Yellow
docker system df
Write-Host ""

# Stop old frontend and backend containers (but not Neo4j)
Write-Host "🛑 Stopping old frontend and backend containers..." -ForegroundColor Yellow
$containersToStop = docker ps -a -q --filter "name=frontend" --filter "name=backend" --filter "name=dojo-ai-pipeline"
if ($containersToStop) {
    docker stop $containersToStop
}
Write-Host "✅ Stopped old containers" -ForegroundColor Green
Write-Host ""

# Remove old frontend and backend containers (but not Neo4j)
Write-Host "🗑️  Removing old frontend and backend containers..." -ForegroundColor Yellow
$containersToRemove = docker ps -a -q --filter "name=frontend" --filter "name=backend" --filter "name=dojo-ai-pipeline"
if ($containersToRemove) {
    docker rm $containersToRemove
}
Write-Host "✅ Removed old containers" -ForegroundColor Green
Write-Host ""

# Remove dangling images
Write-Host "🗑️  Removing dangling images..." -ForegroundColor Yellow
docker image prune -f
Write-Host "✅ Removed dangling images" -ForegroundColor Green
Write-Host ""

# Remove old frontend images
Write-Host "🗑️  Removing old frontend images..." -ForegroundColor Yellow
$frontendImages = docker images --filter "reference=the-samurai-dojo-frontend" --format "{{.ID}}" | Select-Object -Skip 1
if ($frontendImages) {
    docker rmi -f $frontendImages
}
Write-Host "✅ Cleaned frontend images" -ForegroundColor Green

# Remove old backend images
Write-Host "🗑️  Removing old backend images..." -ForegroundColor Yellow
$backendImages = docker images --filter "reference=samurai-dojo-backend" --format "{{.ID}}" | Select-Object -Skip 1
if ($backendImages) {
    docker rmi -f $backendImages
}
Write-Host "✅ Cleaned backend images" -ForegroundColor Green

# Remove old AI pipeline images
Write-Host "🗑️  Removing old AI pipeline images..." -ForegroundColor Yellow
$aiImages = docker images --filter "reference=dojo-ai-pipeline" --format "{{.ID}}" | Select-Object -Skip 1
if ($aiImages) {
    docker rmi -f $aiImages
}
Write-Host "✅ Cleaned AI pipeline images" -ForegroundColor Green
Write-Host ""

# Remove build cache
Write-Host "🗑️  Removing Docker build cache..." -ForegroundColor Yellow
docker builder prune -f
Write-Host "✅ Removed build cache" -ForegroundColor Green
Write-Host ""

# Remove unused volumes (but preserve Neo4j volumes)
Write-Host "🗑️  Removing unused volumes (preserving Neo4j data)..." -ForegroundColor Yellow
$volumes = docker volume ls -q | Where-Object { $_ -notmatch "neo4j" }
if ($volumes) {
    docker volume rm $volumes 2>$null
}
Write-Host "✅ Removed unused volumes" -ForegroundColor Green
Write-Host ""

# Show final disk usage
Write-Host "📊 Final Docker disk usage:" -ForegroundColor Yellow
docker system df
Write-Host ""

Write-Host "✅ Cleanup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "🔒 Protected resources:" -ForegroundColor Cyan
Write-Host "  - Neo4j container: samurai-dojo-neo4j"
Write-Host "  - Neo4j volume: samurai-dojo-neo4j-data"
Write-Host ""
Write-Host "Run './rebuild.sh' to rebuild frontend and backend" -ForegroundColor Yellow
