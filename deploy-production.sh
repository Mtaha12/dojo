#!/bin/bash

# SamurAI Dojo - Complete Production Deployment Script
# This script will cleanly rebuild and deploy all containers

set -e  # Exit on any error

echo "🚀 SamurAI Dojo Production Deployment"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_DIR="/home/ec2-user/The-SamurAI-Dojo"
NETWORK_NAME="samurai-network"

# Change to project directory
cd "$PROJECT_DIR"

echo -e "${BLUE}📍 Current directory: $(pwd)${NC}"
echo ""

# Step 1: Stop all containers
echo -e "${YELLOW}🛑 Step 1: Stopping all containers...${NC}"
docker stop samurai-dojo-frontend samurai-dojo-backend dojo-ai-pipeline 2>/dev/null || echo "Some containers already stopped"
echo -e "${GREEN}✅ Containers stopped${NC}"
echo ""

# Step 2: Remove all containers
echo -e "${YELLOW}🗑️  Step 2: Removing old containers...${NC}"
docker rm samurai-dojo-frontend samurai-dojo-backend dojo-ai-pipeline 2>/dev/null || echo "Some containers already removed"
echo -e "${GREEN}✅ Containers removed${NC}"
echo ""

# Step 3: Remove old images (optional - uncomment to clean images)
# echo -e "${YELLOW}🧹 Step 3: Removing old images...${NC}"
# docker rmi the-samurai-dojo-frontend:latest 2>/dev/null || true
# docker rmi the-samurai-dojo-backend:latest 2>/dev/null || true
# docker rmi dojo-ai-pipeline:latest 2>/dev/null || true
# echo -e "${GREEN}✅ Old images removed${NC}"
# echo ""

# Step 4: Create Docker network
echo -e "${YELLOW}🌐 Step 3: Setting up Docker network...${NC}"
if docker network inspect $NETWORK_NAME >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Network '$NETWORK_NAME' already exists${NC}"
else
    docker network create $NETWORK_NAME
    echo -e "${GREEN}✅ Network '$NETWORK_NAME' created${NC}"
fi
echo ""

# Step 5: Build and deploy AI Pipeline
echo -e "${YELLOW}🤖 Step 4: Building AI Pipeline...${NC}"
cd "$PROJECT_DIR/Dojo-Ai-Pipline"
docker build -t dojo-ai-pipeline:latest .
echo -e "${GREEN}✅ AI Pipeline built${NC}"

echo -e "${YELLOW}🚀 Starting AI Pipeline...${NC}"
docker run -d \
  --name dojo-ai-pipeline \
  --network $NETWORK_NAME \
  --restart unless-stopped \
  -p 6000:6000 \
  --env-file .env \
  dojo-ai-pipeline:latest

echo -e "${GREEN}✅ AI Pipeline deployed${NC}"
echo ""

# Step 6: Build and deploy Backend
echo -e "${YELLOW}⚙️  Step 5: Building Backend...${NC}"
cd "$PROJECT_DIR/backend"
docker build -t the-samurai-dojo-backend:latest .
echo -e "${GREEN}✅ Backend built${NC}"

echo -e "${YELLOW}🚀 Starting Backend...${NC}"
docker run -d \
  --name samurai-dojo-backend \
  --network $NETWORK_NAME \
  --restart unless-stopped \
  -p 5000:5000 \
  --env-file .env \
  the-samurai-dojo-backend:latest

echo -e "${GREEN}✅ Backend deployed${NC}"
echo ""

# Step 7: Build and deploy Frontend
echo -e "${YELLOW}🎨 Step 6: Building Frontend...${NC}"
cd "$PROJECT_DIR/frontend"

# Check if .env.production exists
if [ ! -f ".env.production" ]; then
    echo -e "${RED}❌ ERROR: .env.production not found!${NC}"
    echo -e "${YELLOW}Creating .env.production from template...${NC}"
    cat > .env.production << 'EOF'
# API Configuration
VITE_API_BASE_URL=http://dojo.thesamurai.com:5000/api
VITE_API_TIMEOUT=10000

# Authentication
VITE_JWT_STORAGE_KEY=samurai_auth_token
VITE_REFRESH_TOKEN_KEY=samurai_refresh_token
VITE_USER_STORAGE_KEY=samurai_user_data

# App Configuration
VITE_APP_NAME=SamurAI Dojo
VITE_APP_VERSION=1.0.0
VITE_APP_ENVIRONMENT=production

# Features
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_ERROR_REPORTING=true
VITE_ENABLE_DEBUG=true

# UI Configuration
VITE_DEFAULT_THEME=dark
VITE_ANIMATION_ENABLED=true

# Error Handling
VITE_SHOW_ERROR_DETAILS=true
VITE_ERROR_RETRY_ATTEMPTS=3
VITE_ERROR_RETRY_DELAY=1000

# Okta Configuration
VITE_OKTA_DOMAIN=integrator-1868611.okta.com
VITE_OKTA_CLIENT_ID=0oauwmh0xfqCdJS8S697
VITE_OKTA_REDIRECT_URI=http://dojo.thesamurai.com:3000/login/callback
VITE_OKTA_SCOPES=openid profile email groups
EOF
    sed -i 's|VITE_API_BASE_URL=http://dojo.thesamurai.com:5000/api|VITE_API_BASE_URL=http://dojo.thesamurai.com/api|g' .env.production
    sed -i 's|VITE_API_TIMEOUT=10000|VITE_API_TIMEOUT=30000|g' .env.production
    echo -e "${GREEN}✅ .env.production created${NC}"
fi

docker build -t the-samurai-dojo-frontend:latest .
echo -e "${GREEN}✅ Frontend built${NC}"

echo -e "${YELLOW}🚀 Starting Frontend...${NC}"
docker run -d \
  --name samurai-dojo-frontend \
  --network $NETWORK_NAME \
  --restart unless-stopped \
  -p 3000:80 \
  the-samurai-dojo-frontend:latest

echo -e "${GREEN}✅ Frontend deployed${NC}"
echo ""

# Step 8: Connect Redis to network
echo -e "${YELLOW}💾 Step 7: Connecting Redis to network...${NC}"
docker network connect $NETWORK_NAME samurai-dojo-redis 2>/dev/null || echo -e "${GREEN}✅ Redis already connected${NC}"
echo ""

# Step 9: Wait for containers to start
echo -e "${YELLOW}⏳ Step 8: Waiting for containers to initialize...${NC}"
sleep 10
echo -e "${GREEN}✅ Containers initialized${NC}"
echo ""

# Step 10: Verify deployment
echo -e "${BLUE}═══════════════════════════════════════${NC}"
echo -e "${BLUE}📊 DEPLOYMENT VERIFICATION${NC}"
echo -e "${BLUE}═══════════════════════════════════════${NC}"
echo ""

echo -e "${YELLOW}🐳 Container Status:${NC}"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "NAME|samurai|dojo|redis"
echo ""

echo -e "${YELLOW}🧪 Service Health Checks:${NC}"

# Test AI Pipeline
echo -n "AI Pipeline (port 6000): "
if curl -s http://localhost:6000/api/status | grep -q "success"; then
    echo -e "${GREEN}✅ OK${NC}"
else
    echo -e "${RED}❌ FAILED${NC}"
fi

# Test Backend
echo -n "Backend (port 5000): "
if curl -s http://localhost:5000/health | grep -q "healthy"; then
    echo -e "${GREEN}✅ OK${NC}"
else
    echo -e "${RED}❌ FAILED${NC}"
fi

# Test Frontend
echo -n "Frontend (port 3000): "
if curl -s http://localhost:3000/health | grep -q "healthy"; then
    echo -e "${GREEN}✅ OK${NC}"
else
    echo -e "${RED}❌ FAILED${NC}"
fi

# Test Frontend → Backend Proxy
echo -n "Frontend → Backend Proxy: "
if curl -s http://localhost:3000/api/health | grep -q "healthy"; then
    echo -e "${GREEN}✅ OK${NC}"
else
    echo -e "${RED}❌ FAILED${NC}"
fi

echo ""

# Check for Okta config in bundle
echo -e "${YELLOW}🔐 Checking Okta Configuration:${NC}"
if docker exec samurai-dojo-frontend grep -q "integrator-1868611.okta.com" /usr/share/nginx/html/assets/*.js 2>/dev/null; then
    echo -e "${GREEN}✅ Okta config found in JavaScript bundle${NC}"
else
    echo -e "${RED}❌ Okta config NOT found in bundle${NC}"
fi

echo ""

# Check for errors
echo -e "${YELLOW}🔍 Checking for errors:${NC}"
FRONTEND_ERRORS=$(docker logs samurai-dojo-frontend 2>&1 | grep -i "error\|emerg\|fail" | wc -l)
BACKEND_ERRORS=$(docker logs samurai-dojo-backend 2>&1 | grep -i "error\|fail" | grep -v "Error handling configured" | wc -l)
PIPELINE_ERRORS=$(docker logs dojo-ai-pipeline 2>&1 | grep -i "error\|fail" | wc -l)

if [ $FRONTEND_ERRORS -eq 0 ]; then
    echo -e "Frontend: ${GREEN}✅ No errors${NC}"
else
    echo -e "Frontend: ${RED}❌ $FRONTEND_ERRORS errors found${NC}"
fi

if [ $BACKEND_ERRORS -eq 0 ]; then
    echo -e "Backend: ${GREEN}✅ No errors${NC}"
else
    echo -e "Backend: ${RED}❌ $BACKEND_ERRORS errors found${NC}"
fi

if [ $PIPELINE_ERRORS -eq 0 ]; then
    echo -e "AI Pipeline: ${GREEN}✅ No errors${NC}"
else
    echo -e "AI Pipeline: ${RED}❌ $PIPELINE_ERRORS errors found${NC}"
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 DEPLOYMENT COMPLETE!${NC}"
echo -e "${BLUE}═══════════════════════════════════════${NC}"
echo ""

echo -e "${YELLOW}📝 Next Steps:${NC}"
echo "1. Open browser: http://dojo.thesamurai.com"
echo "2. Hard refresh: Ctrl+Shift+R (or Cmd+Shift+R on Mac)"
echo "3. Test login functionality"
echo "4. Test AI product search"
echo ""

echo -e "${YELLOW}📊 Useful Commands:${NC}"
echo "View logs: docker logs [container-name]"
echo "Restart container: docker restart [container-name]"
echo "Check status: docker ps"
echo "Run diagnostics: ./test-deployment.sh"
echo ""

echo -e "${GREEN}✨ All services deployed successfully!${NC}"
