#!/bin/bash

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "========================================="
echo "Starting Event App..."
echo "========================================="

# Check if PostgreSQL is running
echo ""
echo "[1/5] Checking PostgreSQL..."
if ! pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
    echo "PostgreSQL is not running. Attempting to start..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if command -v brew &> /dev/null; then
            brew services start postgresql@14 2>/dev/null || brew services start postgresql 2>/dev/null
            sleep 2
        fi
    else
        # Linux
        sudo systemctl start postgresql 2>/dev/null || sudo service postgresql start 2>/dev/null
        sleep 2
    fi

    # Check again
    if ! pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
        echo "ERROR: Could not start PostgreSQL"
        echo "Please start PostgreSQL manually:"
        echo "  macOS:  brew services start postgresql"
        echo "  Linux:  sudo systemctl start postgresql"
        exit 1
    fi
fi
echo "PostgreSQL is running"

# Setup backend
echo ""
echo "[2/5] Setting up backend..."
cd backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install/update dependencies
if [ ! -f "venv/.deps_installed" ] || [ "requirements.txt" -nt "venv/.deps_installed" ]; then
    echo "Installing Python dependencies..."
    pip install -q --upgrade pip
    pip install -q -r requirements.txt
    touch venv/.deps_installed
else
    echo "Python dependencies up to date"
fi

# Run database migrations
echo ""
echo "[3/6] Running database migrations..."
alembic upgrade head 2>/dev/null || echo "Migrations skipped (may already be current)"

# Seed the database
echo ""
echo "[4/6] Seeding database..."
python -m app.db.seed 2>/dev/null || echo "Base seed skipped (may already exist)"
python -m app.db.seed_tags 2>/dev/null || echo "Tags seed skipped (may already exist)"

cd ..

# Setup frontend
echo ""
echo "[5/6] Setting up frontend..."
cd front-main

# Install npm dependencies if needed
if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules/.package-lock.json" ]; then
    echo "Installing npm dependencies..."
    npm install --silent
else
    echo "npm dependencies up to date"
fi

cd ..

# Kill any existing processes on required ports
echo ""
echo "[6/6] Starting servers..."
for PORT in 8000 3000 3001 5173; do
    EXISTING=$(lsof -ti :$PORT 2>/dev/null)
    if [ -n "$EXISTING" ]; then
        echo "Killing existing process on port $PORT..."
        kill -9 $EXISTING 2>/dev/null
        sleep 0.5
    fi
done

# Start backend
echo "Starting backend server..."
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 2

# Start frontend
echo "Starting frontend server..."
cd front-main
npm run dev &
FRONTEND_PID=$!
cd ..

# Wait for frontend to start
sleep 2

echo ""
echo "========================================="
echo "Event App is running!"
echo "========================================="
echo "Backend:  http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo "API Docs: http://localhost:8000/docs"
echo "========================================="
echo ""
echo "Press Ctrl+C to stop all services"
echo "Or run ./stop.sh in another terminal"

# Trap Ctrl+C to stop both processes
trap 'echo ""; echo "Stopping services..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0' INT TERM

# Wait for both processes
wait
