#!/bin/bash

# Dojo AI Pipeline - Deployment Script
# Usage: ./deploy.sh [build|start|stop|restart|logs|status]

set -e

CONTAINER_NAME="dojo-ai-pipeline"
IMAGE_NAME="dojo-ai-pipeline:latest"

echo "🚀 Dojo AI Pipeline Deployment Script"
echo "======================================="

# Function: Build Docker image
build() {
    echo "📦 Building Docker image..."
    docker build -t $IMAGE_NAME .
    echo "✅ Image built successfully!"
}

# Function: Start container
start() {
    echo "🟢 Starting container..."
    
    # Check if container exists and is running
    if [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
        echo "⚠️  Container is already running!"
        return
    fi
    
    # Check if container exists but is stopped
    if [ "$(docker ps -aq -f name=$CONTAINER_NAME)" ]; then
        echo "♻️  Starting existing container..."
        docker start $CONTAINER_NAME
    else
        echo "🆕 Creating new container..."
        docker run -d \
            --name $CONTAINER_NAME \
            --restart unless-stopped \
            -p 6000:6000 \
            --env-file .env \
            $IMAGE_NAME
    fi
    
    echo "✅ Container started!"
    echo ""
    echo "📊 Container status:"
    docker ps -f name=$CONTAINER_NAME
}

# Function: Stop container
stop() {
    echo "🔴 Stopping container..."
    docker stop $CONTAINER_NAME
    echo "✅ Container stopped!"
}

# Function: Restart container
restart() {
    echo "🔄 Restarting container..."
    docker restart $CONTAINER_NAME
    echo "✅ Container restarted!"
}

# Function: View logs
logs() {
    echo "📄 Viewing container logs (Ctrl+C to exit)..."
    docker logs -f --tail 100 $CONTAINER_NAME
}

# Function: Check status
status() {
    echo "📊 Container Status:"
    echo "==================="
    
    if [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
        docker ps -f name=$CONTAINER_NAME
        echo ""
        echo "🔍 Health Check:"
        curl -s http://localhost:6000/api/status | python3 -m json.tool || echo "❌ API not responding"
    else
        echo "❌ Container is not running"
    fi
}

# Function: Full deployment
deploy() {
    echo "🚀 Full deployment starting..."
    build
    
    # Stop and remove old container if exists
    if [ "$(docker ps -aq -f name=$CONTAINER_NAME)" ]; then
        echo "🗑️  Removing old container..."
        docker stop $CONTAINER_NAME 2>/dev/null || true
        docker rm $CONTAINER_NAME 2>/dev/null || true
    fi
    
    start
    
    echo ""
    echo "⏳ Waiting for container to be healthy..."
    sleep 5
    
    status
    
    echo ""
    echo "✅ Deployment complete!"
}

# Function: Clean up
clean() {
    echo "🧹 Cleaning up..."
    
    if [ "$(docker ps -aq -f name=$CONTAINER_NAME)" ]; then
        docker stop $CONTAINER_NAME 2>/dev/null || true
        docker rm $CONTAINER_NAME 2>/dev/null || true
    fi
    
    docker rmi $IMAGE_NAME 2>/dev/null || true
    
    echo "✅ Cleanup complete!"
}

# Main script logic
case "$1" in
    build)
        build
        ;;
    start)
        start
        ;;
    stop)
        stop
        ;;
    restart)
        restart
        ;;
    logs)
        logs
        ;;
    status)
        status
        ;;
    deploy)
        deploy
        ;;
    clean)
        clean
        ;;
    *)
        echo "Usage: $0 {build|start|stop|restart|logs|status|deploy|clean}"
        echo ""
        echo "Commands:"
        echo "  build   - Build Docker image"
        echo "  start   - Start container"
        echo "  stop    - Stop container"
        echo "  restart - Restart container"
        echo "  logs    - View container logs"
        echo "  status  - Check container status"
        echo "  deploy  - Full deployment (build + start)"
        echo "  clean   - Remove container and image"
        exit 1
        ;;
esac
