# EvntHub - AWS Deployment Guide

Complete guide for deploying EvntHub to AWS EC2.

---

## Current Deployment

| Property | Value |
|----------|-------|
| **Status** | Live |
| **EC2 IP** | 3.7.71.147 |
| **Region** | ap-south-1 (Mumbai) |
| **Instance** | t3.small (2 vCPUs, 2 GB RAM) |
| **Key Pair** | evnthub.pem |

### Access URLs

| Service | URL |
|---------|-----|
| Frontend | http://3-7-71-147.nip.io |
| Backend API | http://3-7-71-147.nip.io:8000 |
| API Docs | http://3-7-71-147.nip.io:8000/docs |

### Why nip.io?

Google OAuth requires a domain name (not raw IP). We use [nip.io](https://nip.io) - a free wildcard DNS service that resolves `3-7-71-147.nip.io` to `3.7.71.147`.

### SSH Access

```bash
ssh -i evnthub.pem ubuntu@3.7.71.147
```

### Google OAuth Configuration

OAuth app is in **Testing** mode. Authorized origins/redirects:
- `http://3-7-71-147.nip.io`
- `http://3-7-71-147.nip.io/auth/callback`

Test users must be added in Google Cloud Console → OAuth consent screen → Test users.

---

## Table of Contents

1. [Region Selection](#region-selection)
2. [Prerequisites](#prerequisites)
3. [Quick Start](#quick-start)
4. [Detailed Setup](#detailed-setup)
5. [Configuration](#configuration)
6. [Deployment](#deployment)
7. [Management](#management)
8. [Migrating to RDS](#migrating-to-rds)
9. [Troubleshooting](#troubleshooting)

---

## Region Selection

**Target Users**: Uzbekistan / Central Asia

| Region | Location | Distance | Latency | Recommended |
|--------|----------|----------|---------|-------------|
| **ap-south-1** | Mumbai, India | ~1,800 km | 50-80ms | **YES** |
| me-central-1 | UAE (Dubai) | ~2,300 km | 60-90ms | Alternative |
| me-south-1 | Bahrain | ~2,500 km | 70-100ms | Alternative |
| eu-central-1 | Frankfurt | ~4,000 km | 100-130ms | No |

**Use `ap-south-1` (Mumbai)** for best latency to Central Asia.

---

## Prerequisites

### AWS Requirements
- AWS Account
- SSH key pair for EC2 access

### Recommended Instance
- **Region**: ap-south-1 (Mumbai)
- **Type**: t3.small (2 vCPUs, 2 GB RAM)
- **OS**: Ubuntu Server 22.04 LTS
- **Storage**: 20 GB gp3
- **Estimated Cost**: ~$15/month

---

## Quick Start

### 1. Launch EC2 Instance

1. **IMPORTANT**: Select region **Asia Pacific (Mumbai) ap-south-1** in top-right corner
2. Go to AWS Console -> EC2 -> Launch Instance
2. **Name**: evnthub-prod
3. **AMI**: Ubuntu Server 22.04 LTS
4. **Instance Type**: t3.small
5. **Key Pair**: Create new or use existing
6. **Storage**: 20 GB gp3
7. **Security Group**: Allow these ports:

| Type | Port | Source | Description |
|------|------|--------|-------------|
| SSH | 22 | Your IP | SSH access |
| HTTP | 80 | 0.0.0.0/0 | Frontend |
| Custom TCP | 8000 | 0.0.0.0/0 | Backend API |

### 2. Connect to Instance

```bash
# Set key permissions
chmod 400 your-key.pem

# Connect
ssh -i your-key.pem ubuntu@YOUR_EC2_IP
```

### 3. Run Setup Script

```bash
# Clone repository
cd /opt
sudo git clone https://github.com/YOUR_USERNAME/event-app.git evnthub
sudo chown -R ubuntu:ubuntu evnthub

# Run setup
cd evnthub/aws-deployment/scripts
sudo bash setup-ec2.sh

# Reboot
sudo reboot
```

### 4. Configure Environment

After reboot, reconnect and:

```bash
cd /opt/evnthub/aws-deployment

# Copy environment template
cp .env.example .env

# Generate a secret key
openssl rand -base64 64

# Edit .env file
nano .env
```

Fill in these values in `.env`:
- `POSTGRES_PASSWORD` - Strong database password
- `SECRET_KEY` - Paste the generated secret
- `BACKEND_CORS_ORIGINS` - Your EC2 IP: `["http://YOUR_EC2_IP"]`
- `GOOGLE_CLIENT_ID` - From Google Cloud Console
- `GOOGLE_CLIENT_SECRET` - From Google Cloud Console
- `VITE_API_BASE_URL` - `http://YOUR_EC2_IP:8000/api`

### 5. Deploy

```bash
cd /opt/evnthub/aws-deployment/scripts
bash deploy.sh --build
```

### 6. Access Application

```
Frontend: http://YOUR_EC2_IP
Backend API: http://YOUR_EC2_IP:8000
API Docs: http://YOUR_EC2_IP:8000/docs
```

---

## Detailed Setup

### Security Group Configuration

Create a security group with these inbound rules:

| Type | Protocol | Port | Source | Description |
|------|----------|------|--------|-------------|
| SSH | TCP | 22 | My IP | SSH access |
| HTTP | TCP | 80 | 0.0.0.0/0 | Frontend |
| HTTPS | TCP | 443 | 0.0.0.0/0 | HTTPS (future) |
| Custom TCP | TCP | 8000 | 0.0.0.0/0 | Backend API |

### Elastic IP (Recommended)

1. Go to EC2 -> Elastic IPs -> Allocate
2. Associate with your instance
3. Use this IP for your domain

---

## Configuration

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `POSTGRES_USER` | Database username | `evnthub` |
| `POSTGRES_PASSWORD` | Database password | Strong random password |
| `POSTGRES_DB` | Database name | `evnthub_db` |
| `SECRET_KEY` | JWT secret key | `openssl rand -base64 64` |
| `BACKEND_CORS_ORIGINS` | Allowed origins | `["http://YOUR_IP"]` |
| `GOOGLE_CLIENT_ID` | Google OAuth ID | From Google Console |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Secret | From Google Console |
| `VITE_API_BASE_URL` | API URL for frontend | `http://YOUR_IP:8000/api` |

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create or select a project
3. Go to APIs & Services -> Credentials
4. Create OAuth 2.0 Client ID
5. Add authorized JavaScript origins:
   - `http://YOUR_EC2_IP`
6. Add authorized redirect URIs:
   - `http://YOUR_EC2_IP`
   - `http://YOUR_EC2_IP/auth/callback`

---

## Deployment

### First Time Deployment

```bash
cd /opt/evnthub/aws-deployment/scripts
bash deploy.sh --build
```

### Update Deployment

```bash
# Pull latest code and rebuild
bash deploy.sh --pull --build
```

### Quick Restart (no rebuild)

```bash
bash deploy.sh
```

---

## Management

### View Services

```bash
cd /opt/evnthub/aws-deployment
docker compose ps
```

### View Logs

```bash
# All logs
docker compose logs -f

# Backend only
docker compose logs -f backend

# Database only
docker compose logs -f postgres
```

### Restart Services

```bash
docker compose restart

# Restart specific service
docker compose restart backend
```

### Stop All Services

```bash
docker compose down
```

### Check Resource Usage

```bash
# Memory
free -h

# Docker stats
docker stats
```

---

## Migrating to RDS

When you're ready to migrate to RDS for better reliability:

### 1. Create RDS Instance

1. Go to AWS RDS -> Create database
2. **Engine**: PostgreSQL 15
3. **Template**: Free tier (db.t3.micro)
4. **Settings**: Set master password
5. **Connectivity**: Same VPC as EC2
6. **Security Group**: Allow port 5432 from EC2

### 2. Export Current Data

```bash
# On EC2
docker exec evnthub-postgres pg_dump -U evnthub evnthub_db > backup.sql
```

### 3. Import to RDS

```bash
# Install PostgreSQL client if needed
sudo apt install postgresql-client

# Import
psql -h YOUR_RDS_ENDPOINT -U postgres -d evnthub_db < backup.sql
```

### 4. Update Configuration

Edit `.env`:
```bash
# Comment out local database vars
# POSTGRES_USER=evnthub
# POSTGRES_PASSWORD=...

# Update docker-compose.yml to use RDS
# Change DATABASE_URL in backend service:
# DATABASE_URL=postgresql://postgres:PASSWORD@YOUR_RDS_ENDPOINT:5432/evnthub_db
```

### 5. Remove Local Database

Edit `docker-compose.yml` to remove the `postgres` service, then:

```bash
bash deploy.sh --build
```

---

## Troubleshooting

### Service Won't Start

```bash
# Check logs
docker compose logs backend

# Check if port is in use
sudo lsof -i :8000
```

### Database Connection Error

```bash
# Check if PostgreSQL is running
docker compose ps postgres

# Check database logs
docker compose logs postgres
```

### Out of Memory

```bash
# Check memory
free -h

# Check swap
swapon --show

# Clean Docker
docker system prune -af
```

### Frontend Can't Connect to Backend

1. Check CORS settings in `.env`
2. Check `VITE_API_BASE_URL` is correct
3. Rebuild frontend: `docker compose up -d --build frontend`

### SSH Connection Refused

1. Check Security Group allows your IP on port 22
2. Check EC2 instance is running
3. Verify key permissions: `chmod 400 your-key.pem`

---

## Useful Commands

```bash
# SSH to server
ssh -i your-key.pem ubuntu@YOUR_EC2_IP

# Deploy with rebuild
cd /opt/evnthub/aws-deployment/scripts && bash deploy.sh --build

# View logs
cd /opt/evnthub/aws-deployment && docker compose logs -f

# Restart all
cd /opt/evnthub/aws-deployment && docker compose restart

# Check status
cd /opt/evnthub/aws-deployment && docker compose ps

# Clean Docker resources
docker system prune -af
```

---

## Cost Estimate (ap-south-1 Mumbai)

| Resource | Monthly Cost |
|----------|--------------|
| EC2 t3.small | ~$15 |
| EBS 20GB gp3 | ~$2 |
| Data Transfer | ~$1-5 |
| **Total** | **~$18-22/month** |

Note: Mumbai region pricing is similar to other regions. Data transfer costs depend on traffic.

### Optional (for RDS migration later)
| Resource | Monthly Cost |
|----------|--------------|
| RDS db.t3.micro | Free (12 months) then ~$13 |

---

## Support

- Repository: https://github.com/YOUR_USERNAME/event-app
- AWS Documentation: https://docs.aws.amazon.com/
