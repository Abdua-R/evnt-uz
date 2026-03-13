# Event App

A university event aggregator platform with event discovery, social connections, and notifications.

## Quick Start

### Start Both Services
```bash
./start.sh
```

### Stop Both Services
```bash
./stop.sh
```

## Manual Start

### Backend (Python/FastAPI)
```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend (Next.js)
```bash
cd front-main
npm install
npm run dev
```

## URLs

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs

## Documentation

- `INTEGRATION_PROGRESS.md` - Current implementation status and progress
- `FRONTEND_INTEGRATION_GUIDE.md` - API reference for frontend integration
- `User Stories _ MVP.md` - Feature requirements and user stories
