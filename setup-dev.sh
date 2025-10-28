#!/bin/bash

# DBN Platform - Development Environment Setup Script
# This script sets up the development environment for the DBN Platform

set -e  # Exit on error

echo "🚀 Setting up DBN Platform Development Environment"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js version
echo -e "\n${YELLOW}Checking Node.js version...${NC}"
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo -e "${RED}Error: Node.js 20 or higher is required${NC}"
    echo "Current version: $(node -v)"
    exit 1
fi
echo -e "${GREEN}✓ Node.js version: $(node -v)${NC}"

# Check npm version
echo -e "\n${YELLOW}Checking npm version...${NC}"
NPM_VERSION=$(npm -v | cut -d'.' -f1)
if [ "$NPM_VERSION" -lt 9 ]; then
    echo -e "${RED}Error: npm 9 or higher is required${NC}"
    echo "Current version: $(npm -v)"
    exit 1
fi
echo -e "${GREEN}✓ npm version: $(npm -v)${NC}"

# Check Docker
echo -e "\n${YELLOW}Checking Docker...${NC}"
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: Docker is not installed${NC}"
    echo "Please install Docker: https://docs.docker.com/get-docker/"
    exit 1
fi
echo -e "${GREEN}✓ Docker version: $(docker --version)${NC}"

# Check Docker Compose
echo -e "\n${YELLOW}Checking Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}Error: Docker Compose is not installed${NC}"
    echo "Please install Docker Compose: https://docs.docker.com/compose/install/"
    exit 1
fi
echo -e "${GREEN}✓ Docker Compose version: $(docker-compose --version)${NC}"

# Install dependencies
echo -e "\n${YELLOW}Installing npm dependencies...${NC}"
npm install
echo -e "${GREEN}✓ Dependencies installed${NC}"

# Create .env file if it doesn't exist
echo -e "\n${YELLOW}Setting up environment variables...${NC}"
if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${GREEN}✓ Created .env file from .env.example${NC}"
    echo -e "${YELLOW}⚠️  Please update .env with your configuration${NC}"
else
    echo -e "${GREEN}✓ .env file already exists${NC}"
fi

# Create required directories
echo -e "\n${YELLOW}Creating required directories...${NC}"
mkdir -p storage/keys
mkdir -p storage/documents
mkdir -p logs
mkdir -p tmp/uploads
mkdir -p processes
echo -e "${GREEN}✓ Directories created${NC}"

# Start Docker services
echo -e "\n${YELLOW}Starting Docker services...${NC}"
docker-compose up -d
echo -e "${GREEN}✓ Docker services started${NC}"

# Wait for PostgreSQL to be ready
echo -e "\n${YELLOW}Waiting for PostgreSQL to be ready...${NC}"
for i in {1..30}; do
    if docker exec dbn-postgres pg_isready -U dbn_user -d dbn_platform > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PostgreSQL is ready${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}Error: PostgreSQL failed to start${NC}"
        exit 1
    fi
    echo -n "."
    sleep 1
done

# Wait for Redis to be ready
echo -e "\n${YELLOW}Waiting for Redis to be ready...${NC}"
for i in {1..30}; do
    if docker exec dbn-redis redis-cli ping > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Redis is ready${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}Error: Redis failed to start${NC}"
        exit 1
    fi
    echo -n "."
    sleep 1
done

# Run type checking
echo -e "\n${YELLOW}Running TypeScript type check...${NC}"
npm run typecheck
echo -e "${GREEN}✓ Type check passed${NC}"

# Run linting
echo -e "\n${YELLOW}Running linter...${NC}"
npm run lint
echo -e "${GREEN}✓ Linting passed${NC}"

# Print summary
echo -e "\n${GREEN}=================================================="
echo "✨ Setup Complete!"
echo "==================================================${NC}"
echo ""
echo "Next steps:"
echo "  1. Update .env with your configuration"
echo "  2. Run 'npm run dev' to start the development server"
echo "  3. Visit http://localhost:3000/health to verify"
echo ""
echo "Useful commands:"
echo "  npm run dev          - Start development server"
echo "  npm test             - Run tests"
echo "  npm run docker:logs  - View Docker logs"
echo "  npm run docker:down  - Stop Docker services"
echo ""
echo "Access points:"
echo "  API:      http://localhost:3000"
echo "  pgAdmin:  http://localhost:5050"
echo "  PostgreSQL: localhost:5432"
echo "  Redis:    localhost:6379"
echo ""
