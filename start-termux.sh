#!/bin/bash
# ============================================================================
# EventHub - Termux Start Script (No Docker)
# ============================================================================

set -e

echo "========================================="
echo "Starting Event App (Termux)..."
echo "========================================="

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# ============================================================================
# 1. Check PostgreSQL
# ============================================================================
echo ""
echo "[1/4] Checking PostgreSQL..."

if pg_isready -q 2>/dev/null; then
    echo -e "${GREEN}PostgreSQL is running${NC}"
else
    echo -e "${YELLOW}Starting PostgreSQL...${NC}"
    pg_ctl -D $PREFIX/var/lib/postgresql start -l $PREFIX/var/lib/postgresql/logfile 2>/dev/null || {
        echo -e "${YELLOW}PostgreSQL may already be running or needs initialization${NC}"
    }
    sleep 2
fi

# ============================================================================
# 2. Check Database
# ============================================================================
echo ""
echo "[2/4] Checking database..."

# Create database if not exists
createdb eventhub_db 2>/dev/null && echo -e "${GREEN}Created database: eventhub_db${NC}" || echo "Database exists"

# ============================================================================
# 3. Start Backend
# ============================================================================
echo ""
echo "[3/4] Starting backend..."

cd "$SCRIPT_DIR/backend"

# Activate venv
if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
else
    echo -e "${RED}Virtual environment not found. Run: python3 -m venv venv && pip install -r requirements-termux.txt${NC}"
    exit 1
fi

# Run migrations
echo "Running migrations..."
alembic upgrade head 2>/dev/null || echo -e "${YELLOW}Migrations skipped${NC}"

# Kill existing backend
pkill -f "uvicorn app.main:app" 2>/dev/null || true
sleep 1

# Start backend in background
nohup uvicorn app.main:app --host 0.0.0.0 --port 8000 > "$SCRIPT_DIR/backend.log" 2>&1 &
BACKEND_PID=$!
echo -e "${GREEN}Backend started (PID: $BACKEND_PID)${NC}"

# ============================================================================
# 4. Build and Start Frontend
# ============================================================================
echo ""
echo "[4/4] Building and starting frontend..."

cd "$SCRIPT_DIR/front-main"

# Kill existing frontend
pkill -f "vite" 2>/dev/null || true
pkill -f "serve" 2>/dev/null || true
sleep 1

# Build for production (uses .env.production)
echo "Building frontend for production..."
npm run build 2>&1 | tail -5

# Install serve if not present
which serve > /dev/null 2>&1 || npm install -g serve

# Start frontend serving built files
nohup serve -s dist -l 3000 > "$SCRIPT_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo -e "${GREEN}Frontend started (PID: $FRONTEND_PID)${NC}"

# ============================================================================
# Done
# ============================================================================
sleep 3

echo ""
echo "========================================="
echo -e "${GREEN}Event App is running!${NC}"
echo "========================================="
echo "Backend:  http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo "API Docs: http://localhost:8000/docs"
echo ""
echo "Logs:"
echo "  Backend:  $SCRIPT_DIR/backend.log"
echo "  Frontend: $SCRIPT_DIR/frontend.log"
echo ""
echo "To stop: ./stop-termux.sh"
echo "========================================="
