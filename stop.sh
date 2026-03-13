#!/bin/bash

echo "========================================="
echo "Stopping Event App..."
echo "========================================="

STOPPED_COUNT=0

# Stop backend (port 8000)
echo ""
echo "Stopping backend server..."
BACKEND_PIDS=$(lsof -ti :8000 2>/dev/null)
if [ -n "$BACKEND_PIDS" ]; then
    echo "$BACKEND_PIDS" | xargs kill -9 2>/dev/null
    echo "Backend stopped (PID: $BACKEND_PIDS)"
    STOPPED_COUNT=$((STOPPED_COUNT + 1))
else
    echo "No backend process found on port 8000"
fi

# Stop frontend on multiple possible ports
echo ""
echo "Stopping frontend servers..."
FRONTEND_PORTS=(3000 3001 3002 3003 5173)

for PORT in "${FRONTEND_PORTS[@]}"; do
    FRONTEND_PIDS=$(lsof -ti :$PORT 2>/dev/null)
    if [ -n "$FRONTEND_PIDS" ]; then
        echo "$FRONTEND_PIDS" | xargs kill -9 2>/dev/null
        echo "Stopped process on port $PORT (PID: $FRONTEND_PIDS)"
        STOPPED_COUNT=$((STOPPED_COUNT + 1))
    fi
done

echo ""
echo "========================================="
if [ $STOPPED_COUNT -eq 0 ]; then
    echo "No running processes found"
else
    echo "Stopped $STOPPED_COUNT process(es)"
fi
echo "Event App stopped"
echo "========================================="
