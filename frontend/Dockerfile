# Multi-stage build for React frontend
FROM node:18-alpine as builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies for build)
RUN npm ci

# Copy .env.production file FIRST (contains all VITE_ variables)
COPY .env.production .env.production

# Copy source code
COPY . .

# Build the React app
RUN npm run build

# Production stage - serve with Nginx
FROM nginx:alpine

# Copy built React app to nginx html directory
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
