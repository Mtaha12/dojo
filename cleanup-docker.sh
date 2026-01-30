#!/bin/bash

echo "🧹 Safe Docker Cleanup - Preserving ALL Running Containers"
echo "============================================================"
echo ""

# Show running containers that will NOT be touched
echo "� Running containers (WILL NOT BE TOUCHED):"
docker ps --format "   ✓ {{.Names}} ({{.Status}})"
echo ""

# Show current disk usage
echo "📊 Current Docker disk usage:"
docker system df
echo ""

# 1. Remove ONLY stopped containers (running ones are safe)
echo "🗑️  Removing stopped containers only..."
docker container prune -f
echo "✅ Removed stopped containers"
echo ""

# 2. Remove dangling images (unused intermediate images from builds)
echo "🗑️  Removing dangling images (<none> tags)..."
docker image prune -f
echo "✅ Removed dangling images"
echo ""

# 3. Remove unused images (not used by any container - running or stopped)
echo "🗑️  Removing unused images (not used by running containers)..."
docker image prune -a -f --filter "until=24h"
echo "✅ Removed old unused images"
echo ""

# 4. Remove build cache (biggest space saver, safe to remove)
echo "🗑️  Removing Docker build cache..."
docker builder prune -af
echo "✅ Removed all build cache"
echo ""

# 5. Remove only truly unused volumes (NOT attached to any container)
echo "🗑️  Removing unused volumes (not attached to any container)..."
docker volume prune -f
echo "✅ Removed unused volumes"
echo ""

# Show final disk usage
echo "📊 Final Docker disk usage:"
docker system df
echo ""

# Show remaining images
echo "📦 Remaining images:"
docker images --format "   {{.Repository}}:{{.Tag}} ({{.Size}})"
echo ""

echo "✅ Cleanup complete!"
echo ""
echo "🔒 Your running containers are safe:"
docker ps --format "   ✓ {{.Names}}"
echo ""
echo "💡 Now retry your build with: ./rebuild-app-only.sh"
