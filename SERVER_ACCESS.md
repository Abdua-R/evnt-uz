# Server Access Documentation

## Overview
The evnt.uz event platform is deployed on AWS EC2 and accessible via Cloudflare Tunnel for secure SSH access.

## Server Details
- **Domain:** evnt.uz
- **SSH Access:** ssh.evnt.uz (via Cloudflare Tunnel)
- **EC2 IP:** 3.7.71.147
- **Region:** ap-south-1 (Mumbai, India)
- **Instance Type:** t3.small (2 vCPUs, 2 GB RAM)
- **OS:** Ubuntu Server 22.04 LTS
- **User:** u0a288

## Prerequisites
1. **cloudflared** installed on your local machine
   ```bash
   brew install cloudflared  # macOS
   ```

2. **SSH config** already set up at `~/.ssh/config`:
   ```
   Host evnt-server
       HostName ssh.evnt.uz
       ProxyCommand cloudflared access ssh --hostname %h
       User u0a288
   ```

## Connecting to Server

### Method 1: Using SSH Alias (Recommended)
```bash
ssh evnt-server
```

### Method 2: Direct Connection
```bash
ssh u0a288@ssh.evnt.uz
```

### Method 3: Manual Cloudflare Tunnel Command
```bash
ssh -o ProxyCommand="cloudflared access ssh --hostname ssh.evnt.uz" u0a288@ssh.evnt.uz
```

## Once Connected

### Navigate to Project Directory
```bash
cd ~/event-app
```

### Pull Latest Updates from Git
```bash
git pull origin main
```

### View Current Deployment Status
```bash
cd aws-deployment
docker compose ps
```

### Deploy/Restart Services

#### Quick Restart (no rebuild)
```bash
./scripts/deploy.sh
```

#### Full Rebuild
```bash
./scripts/deploy.sh --build
```

#### Pull Code + Deploy
```bash
./scripts/deploy.sh --pull
```

### View Logs

#### All Services
```bash
docker compose logs -f
```

#### Backend Only
```bash
docker compose logs -f backend
```

#### Frontend Only
```bash
docker compose logs -f frontend
```

#### Database Only
```bash
docker compose logs -f postgres
```

### Check Service Health
```bash
docker compose ps
docker stats
```

### Database Operations

#### Access PostgreSQL
```bash
docker exec -it evnthub-postgres psql -U evnthub -d evnthub_db
```

#### Backup Database
```bash
docker exec evnthub-postgres pg_dump -U evnthub evnthub_db > backup_$(date +%Y%m%d).sql
```

### System Monitoring
```bash
# Check disk space
df -h

# Check memory usage
free -h

# Check running processes
htop

# Check Docker resource usage
docker stats
```

## Project Structure on Server
```
/opt/evnthub/                          # Deployment root
├── aws-deployment/
│   ├── docker-compose.yml             # Service orchestration
│   ├── Dockerfile.backend             # Backend container
│   ├── Dockerfile.frontend            # Frontend container
│   ├── .env                           # Production configuration (DO NOT COMMIT)
│   └── scripts/
│       ├── setup-ec2.sh               # Initial server setup
│       └── deploy.sh                  # Deployment script
├── backend/                           # FastAPI application
├── front-main/                        # React frontend
└── .git/                             # Git repository
```

## Current Service URLs
- **Frontend:** http://3-7-71-147.nip.io
- **Backend API:** http://3-7-71-147.nip.io:8000
- **API Docs:** http://3-7-71-147.nip.io:8000/docs

## Important Notes

### Security
- Always use Cloudflare Tunnel for SSH access (port 22 is not exposed publicly)
- Never commit `.env` files to git
- Server has Fail2Ban configured for SSH protection
- UFW firewall is enabled (ports: 22, 80, 443, 8000)

### Environment Configuration
- Production environment variables are in `/opt/evnthub/aws-deployment/.env`
- DO NOT modify `.env` directly on server without backing it up first
- Use `.env.example` as reference for required variables

### Deployment Best Practices
1. Always test locally before deploying
2. Pull latest code: `git pull origin main`
3. Review changes: `git log` or `git diff`
4. Deploy: `./scripts/deploy.sh --build`
5. Monitor logs: `docker compose logs -f`
6. Verify services are healthy: `docker compose ps`

### Database Migrations
```bash
# Backend already handles migrations automatically on startup
# But you can run them manually if needed:
docker exec -it evnthub-backend alembic upgrade head
```

### Troubleshooting

#### Services not starting
```bash
# Check logs
docker compose logs

# Restart services
docker compose down
docker compose up -d

# Full rebuild
./scripts/deploy.sh --build
```

#### Out of disk space
```bash
# Clean Docker images
docker system prune -a

# Check disk usage
df -h
du -sh /opt/evnthub/*
```

#### Database connection issues
```bash
# Check if postgres is running
docker compose ps postgres

# Check postgres logs
docker compose logs postgres

# Restart postgres
docker compose restart postgres
```

## Future Domain Migration
When migrating from nip.io to actual evnt.uz domain:
1. Update DNS records to point to 3.7.71.147
2. Update `BACKEND_CORS_ORIGINS` in `.env`
3. Update Google OAuth redirect URIs in Google Cloud Console
4. Set up SSL/HTTPS with Let's Encrypt
5. Re-deploy: `./scripts/deploy.sh --build`

## Contact
For server issues or access problems, contact the system administrator.

---
*Last Updated: 2026-01-09*
