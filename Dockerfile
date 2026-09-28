# Multi-stage Dockerfile for MERN Talkative Application
# Stage 1: Build frontend (React + Vite)
FROM node:22-alpine AS frontend-builder
WORKDIR /build/client
COPY client/package*.json ./
RUN npm install
COPY client . 
RUN npm run build

# Stage 2: Build backend (Express + Socket.IO)
FROM node:22-alpine AS backend-builder
WORKDIR /build/server
COPY server/package*.json ./
RUN npm install --omit=dev
COPY server . 
RUN npm run check

# Stage 3: Runtime – backend with bundled frontend
FROM node:22-alpine
WORKDIR /app

# Copy production dependencies from backend-builder
COPY --from=backend-builder /build/server/node_modules ./node_modules
COPY --from=backend-builder /build/server/src ./src
COPY --from=backend-builder /build/server/package*.json ./

# Copy built frontend assets
COPY --from=frontend-builder /build/client/dist ./public

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app
USER nodejs

EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "require('http').get('http://localhost:5000/api/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

CMD ["node", "src/server.js"]
