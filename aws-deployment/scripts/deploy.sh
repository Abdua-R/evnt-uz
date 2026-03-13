#!/bin/bash
# ============================================================================
# EvntHub - Deployment Script
# ============================================================================
# Usage:
#   bash deploy.sh          # Deploy without rebuilding
#   bash deploy.sh --build  # Deploy with full rebuild
#   bash deploy.sh --pull   # Pull latest code and deploy
# ============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO] $1${NC}"; }
log_success() { echo -e "${GREEN}[OK] $1${NC}"; }
log_warning() { echo -e "${YELLOW}[WARN] $1${NC}"; }
log_error() { echo -e "${RED}[ERROR] $1${NC}"; }

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

echo "============================================================================"
echo "EvntHub - Deployment"
echo "Started: $(date)"
echo "============================================================================"

# Parse arguments
BUILD_FLAG=""
PULL_FLAG=""

for arg in "$@"; do
    case $arg in
        --build)
            BUILD_FLAG="--build"
            ;;
        --pull)
            PULL_FLAG="true"
            ;;
    esac
done

# =============================================================================
# PRE-CHECKS
# =============================================================================
log_info "Running pre-checks..."

# Check if .env exists
if [ ! -f ".env" ]; then
    log_error ".env file not found!"
    log_info "Copy .env.example to .env and configure it:"
    log_info "  cp .env.example .env"
    log_info "  nano .env"
    exit 1
fi

# Check Docker
if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed"
    exit 1
fi

log_success "Pre-checks passed"

# =============================================================================
# GIT PULL (if requested)
# =============================================================================
if [ "$PULL_FLAG" = "true" ]; then
    log_info "Pulling latest code..."
    cd "$(dirname "$PROJECT_DIR")"
    git pull origin main
    cd "$PROJECT_DIR"
    log_success "Code updated"
fi

# =============================================================================
# DEPLOY
# =============================================================================
log_info "Deploying services..."

# Stop existing services gracefully
docker compose down --remove-orphans 2>/dev/null || true

# Start services
if [ -n "$BUILD_FLAG" ]; then
    log_info "Building and starting services..."
    docker compose up -d --build
else
    log_info "Starting services..."
    docker compose up -d
fi

# =============================================================================
# WAIT FOR HEALTH
# =============================================================================
log_info "Waiting for services to become healthy..."

MAX_WAIT=120
WAITED=0

while [ $WAITED -lt $MAX_WAIT ]; do
    HEALTHY=$(docker compose ps --format json 2>/dev/null | grep -c '"Health": "healthy"' || echo "0")
    TOTAL=$(docker compose ps --format json 2>/dev/null | grep -c '"Name"' || echo "0")

    if [ "$HEALTHY" = "$TOTAL" ] && [ "$TOTAL" != "0" ]; then
        log_success "All services healthy!"
        break
    fi

    echo -n "."
    sleep 5
    WAITED=$((WAITED + 5))
done

echo ""

if [ $WAITED -ge $MAX_WAIT ]; then
    log_warning "Some services may not be healthy yet. Check logs:"
    log_info "docker compose logs"
fi

# =============================================================================
# SUMMARY
# =============================================================================
echo ""
echo "============================================================================"
echo "Deployment Complete!"
echo "============================================================================"
echo ""

# Show service status
docker compose ps

echo ""
log_info "Service URLs:"

# Get EC2 public IP
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo "YOUR_EC2_IP")

echo "  Frontend:  http://$PUBLIC_IP"
echo "  Backend:   http://$PUBLIC_IP:8000"
echo "  API Docs:  http://$PUBLIC_IP:8000/docs"
echo ""

log_info "Useful commands:"
echo "  View logs:     docker compose logs -f"
echo "  View backend:  docker compose logs -f backend"
echo "  Stop all:      docker compose down"
echo "  Restart:       docker compose restart"
echo ""
echo "============================================================================"
