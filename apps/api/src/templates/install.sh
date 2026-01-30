#!/bin/bash

TOKEN=$1
API_URL=$2

if [ -z "$TOKEN" ] || [ -z "$API_URL" ]; then
  echo "Usage: install.sh <TOKEN> <API_URL>"
  exit 1
fi

# 1. Install Node.js if not present
if ! command -v node &> /dev/null; then
    echo "Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

# 2. Create Directory
INSTALL_DIR="/opt/vps-monitor"
sudo mkdir -p $INSTALL_DIR
sudo chown -R $USER:$USER $INSTALL_DIR
cd $INSTALL_DIR

# 3. Create package.json
echo '{
  "name": "vps-monitor-agent",
  "version": "1.0.0",
  "dependencies": {
    "systeminformation": "^5.21.0",
    "axios": "^1.6.0"
  }
}' > package.json

# 4. Install Dependencies
echo "Installing dependencies..."
npm install

# 5. Download Agent
echo "Downloading agent..."
curl -sL "$API_URL/api/agent/script" -o agent.js

# 6. Create Systemd Service
SERVICE_FILE="/etc/systemd/system/vps-monitor.service"
sudo bash -c "cat > $SERVICE_FILE" <<EOF
[Unit]
Description=VPS Monitor Agent
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$INSTALL_DIR
ExecStart=$(which node) $INSTALL_DIR/agent.js
Restart=always
Environment=API_URL=$API_URL
Environment=SERVER_TOKEN=$TOKEN

[Install]
WantedBy=multi-user.target
EOF

# 7. Start Service
echo "Starting service..."
sudo systemctl daemon-reload
sudo systemctl enable vps-monitor
sudo systemctl restart vps-monitor

echo "Installation Complete! Agent is running."
