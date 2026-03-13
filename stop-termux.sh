#!/bin/bash
# ============================================================================
# EventHub - Termux Stop Script
# ============================================================================

echo "Stopping Event App..."

# Stop backend
pkill -f "uvicorn app.main:app" 2>/dev/null && echo "Backend stopped" || echo "Backend not running"

# Stop frontend (both dev and production modes)
pkill -f "vite" 2>/dev/null && echo "Frontend (dev) stopped" || true
pkill -f "serve -s dist" 2>/dev/null && echo "Frontend (prod) stopped" || echo "Frontend not running"

echo "Done!"
