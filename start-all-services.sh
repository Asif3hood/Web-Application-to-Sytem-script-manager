#!/bin/bash

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

clear
echo -e "${BLUE}"
echo "╔════════════════════════════════════════════════════╗"
echo "║                                                    ║"
echo "║    🚀 SYSTEM CONTROL v2.0                          ║"
echo "║       Secure JWT Authentication                    ║"
echo "║                                                    ║"
echo "╚════════════════════════════════════════════════════╝"
echo -e "${NC}"
echo ""

# Kill existing processes on ports
echo -e "${YELLOW}🔄 Stopping existing services...${NC}"
lsof -ti:5000,3000,3001,8080 | xargs kill -9 2>/dev/null || true

# Start Backend
echo -e "${BLUE}🔧 Starting Backend API (Port 5000)...${NC}"
cd backend
npm start &
BACKEND_PID=$!
cd ..

sleep 3

# Check backend health
echo -e "${YELLOW}📡 Checking backend health...${NC}"
if curl -s http://localhost:5000/health > /dev/null; then
    echo -e "${GREEN}✅ Backend is healthy${NC}"
else
    echo -e "${RED}❌ Backend failed to start${NC}"
    exit 1
fi

# Start Frontend
echo -e "${BLUE}🎨 Starting Frontend (Port 3000)...${NC}"
cd frontend
npm start &
FRONTEND_PID=$!
cd ..

sleep 5

echo ""
echo -e "${GREEN}✨ All services started successfully!${NC}"
echo ""
echo -e "${BLUE}══════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}🌐 ACCESS URLs:${NC}"
echo -e "${BLUE}══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Frontend Application:${NC}"
echo -e "  ${YELLOW}http://localhost:3000${NC}"
echo ""
echo -e "${GREEN}Backend API:${NC}"
echo -e "  ${YELLOW}http://localhost:5000${NC}"
echo -e "  ${YELLOW}http://localhost:5000/health${NC} (health check)"
echo ""
echo -e "${GREEN}API Documentation:${NC}"
echo -e "  ${YELLOW}POST /api/login${NC} - Login with credentials"
echo ""
echo -e "${BLUE}══════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}🔑 LOGIN CREDENTIALS:${NC}"
echo -e "${BLUE}══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Username:${NC} admin"
echo -e "${GREEN}Password:${NC} admin123"
echo ""
echo -e "${YELLOW}🔐 JWT Authentication:${NC} Enabled"
echo ""
echo -e "${RED}Press Ctrl+C to stop all services${NC}"
echo ""

# Wait for Ctrl+C
trap 'echo -e "\n${RED}Stopping services...${NC}"; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit' SIGINT

# Keep running
wait