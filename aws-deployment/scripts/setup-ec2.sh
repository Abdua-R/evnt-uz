#!/bin/bash
# ============================================================================
# EvntHub - EC2 Setup Script
# ============================================================================
# This script initializes a fresh Ubuntu 22.04 EC2 instance
# Optimized for: t3.small (2 vCPUs, 2 GB RAM)
#
# Usage:
#   sudo bash setup-ec2.sh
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

echo "============================================================================"
echo "EvntHub - EC2 Setup Script"
echo "Instance: t3.small (2 GB RAM) optimized"
echo "Started: $(date)"
echo "============================================================================"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    log_error "Please run as root (use sudo)"
    exit 1
fi

# =============================================================================
# STEP 1: SYSTEM UPDATE
# =============================================================================
log_info "Updating system packages..."
apt-get update
apt-get upgrade -y
log_success "System updated"

# =============================================================================
# STEP 2: INSTALL DOCKER
# =============================================================================
log_info "Installing Docker..."

apt-get remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true

apt-get install -y \
    apt-transport-https \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

systemctl start docker
systemctl enable docker
usermod -aG docker ubuntu

log_success "Docker installed: $(docker --version)"

# =============================================================================
# STEP 3: CONFIGURE SWAP (2 GB)
# =============================================================================
log_info "Creating 2 GB swap file..."

if swapon --show | grep -q '/swapfile'; then
    log_warning "Swap already exists, skipping"
else
    fallocate -l 2G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile
    swapon /swapfile
    echo '/swapfile none swap sw 0 0' | tee -a /etc/fstab
    sysctl vm.swappiness=10
    echo "vm.swappiness=10" >> /etc/sysctl.conf
    log_success "Swap configured"
fi

# =============================================================================
# STEP 4: CONFIGURE FIREWALL
# =============================================================================
log_info "Configuring firewall..."

apt-get install -y ufw

ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP/Frontend'
ufw allow 443/tcp comment 'HTTPS'
ufw allow 8000/tcp comment 'Backend API'

yes | ufw enable

log_success "Firewall configured"

# =============================================================================
# STEP 5: INSTALL FAIL2BAN
# =============================================================================
log_info "Installing Fail2Ban..."

apt-get install -y fail2ban

cat > /etc/fail2ban/jail.local <<EOF
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port = 22
EOF

systemctl start fail2ban
systemctl enable fail2ban

log_success "Fail2Ban configured"

# =============================================================================
# STEP 6: INSTALL UTILITIES
# =============================================================================
log_info "Installing utilities..."

apt-get install -y \
    git \
    htop \
    vim \
    nano \
    curl \
    wget \
    jq \
    unzip

log_success "Utilities installed"

# =============================================================================
# STEP 7: CREATE PROJECT DIRECTORIES
# =============================================================================
log_info "Creating project directories..."

mkdir -p /opt/evnthub
chown -R ubuntu:ubuntu /opt/evnthub

log_success "Directories created"

# =============================================================================
# STEP 8: SET TIMEZONE (Uzbekistan)
# =============================================================================
log_info "Setting timezone to Asia/Tashkent..."

timedatectl set-timezone Asia/Tashkent
timedatectl set-ntp true

log_success "Timezone set to $(timedatectl show --property=Timezone --value)"

# =============================================================================
# STEP 9: DOCKER LOG ROTATION
# =============================================================================
log_info "Configuring Docker log rotation..."

mkdir -p /etc/docker
cat > /etc/docker/daemon.json <<EOF
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
EOF

systemctl restart docker

log_success "Docker log rotation configured"

# =============================================================================
# SUMMARY
# =============================================================================
echo ""
echo "============================================================================"
echo "EC2 Setup Complete!"
echo "============================================================================"
echo ""
echo "System Info:"
echo "  Region: ap-south-1 (Mumbai) - optimized for Central Asia"
echo "  Timezone: $(timedatectl show --property=Timezone --value)"
echo "  Docker: $(docker --version)"
echo "  Docker Compose: $(docker compose version)"
echo ""
echo "Memory:"
free -h
echo ""
echo "Disk:"
df -h /
echo ""
echo "Next Steps:"
echo "  1. REBOOT: sudo reboot"
echo "  2. Clone your repository to /opt/evnthub"
echo "  3. Configure .env file: cp .env.example .env && nano .env"
echo "  4. Deploy: cd scripts && bash deploy.sh --build"
echo ""
echo "============================================================================"

log_warning "REBOOT REQUIRED - Run: sudo reboot"
