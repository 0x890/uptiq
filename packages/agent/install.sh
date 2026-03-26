#!/usr/bin/env bash
# Uptiq Agent Installer
# Supports: Linux (systemd), macOS (launchd)
# Usage: bash install.sh
set -euo pipefail

# ─── Colors ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
BLUE='\033[0;34m'; BOLD='\033[1m'; NC='\033[0m'

INSTALL_DIR="/opt/uptiq-agent"
SERVICE_NAME="uptiq-agent"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ─── Header ───────────────────────────────────────────────────────────────────
echo -e "${BLUE}${BOLD}"
echo "  ██╗   ██╗██████╗ ████████╗██╗ ██████╗"
echo "  ██║   ██║██╔══██╗╚══██╔══╝██║██╔═══██╗"
echo "  ██║   ██║██████╔╝   ██║   ██║██║   ██║"
echo "  ██║   ██║██╔═══╝    ██║   ██║██║▄▄ ██║"
echo "  ╚██████╔╝██║        ██║   ██║╚██████╔╝"
echo "   ╚═════╝ ╚═╝        ╚═╝   ╚═╝ ╚══▀▀═╝  Agent Installer"
echo -e "${NC}"

# ─── Check requirements ───────────────────────────────────────────────────────
echo -e "${BOLD}Checking requirements...${NC}"

if ! command -v node >/dev/null 2>&1; then
  echo -e "${RED}✗ Node.js not found. Install from https://nodejs.org (v18+)${NC}"
  exit 1
fi

NODE_MAJOR=$(node -e "console.log(process.versions.node.split('.')[0])")
if [ "$NODE_MAJOR" -lt "18" ]; then
  echo -e "${RED}✗ Node.js 18+ required (found $(node --version))${NC}"
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo -e "${RED}✗ npm not found${NC}"
  exit 1
fi

echo -e "${GREEN}✓ Node.js $(node --version)${NC}"

# ─── Gather configuration ─────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}Configuration${NC}"
echo -e "${YELLOW}(Leave blank to use the default shown in brackets)${NC}"
echo ""

read -rp "  Uptiq API URL [http://localhost:4000]: " INPUT_API_URL
API_URL="${INPUT_API_URL:-http://localhost:4000}"

read -rp "  Service API Key: " SERVICE_KEY
if [ -z "$SERVICE_KEY" ]; then
  echo -e "${RED}✗ Service key is required (find it in your .env as SERVICE_API_KEY)${NC}"
  exit 1
fi

read -rp "  Component ID (UUID from Admin > Components): " COMPONENT_ID
if [ -z "$COMPONENT_ID" ]; then
  echo -e "${RED}✗ Component ID is required${NC}"
  exit 1
fi

read -rp "  Metrics to collect [cpu,memory,disk]: " INPUT_METRICS
METRICS="${INPUT_METRICS:-cpu,memory,disk}"

read -rp "  HTTP health check URL (optional — enables response_time + error_rate): " HTTP_URL

read -rp "  Push interval in seconds [30]: " INPUT_INTERVAL
INTERVAL="${INPUT_INTERVAL:-30}"

# Append http to metrics if URL provided
if [ -n "$HTTP_URL" ] && [[ "$METRICS" != *"http"* ]]; then
  METRICS="${METRICS},http"
fi

# ─── Install files ────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}Installing to ${INSTALL_DIR}...${NC}"

if [ -d "$INSTALL_DIR" ]; then
  echo -e "${YELLOW}  Directory exists, updating in place${NC}"
fi

mkdir -p "$INSTALL_DIR"
cp -r "$SCRIPT_DIR/src"          "$INSTALL_DIR/"
cp    "$SCRIPT_DIR/package.json" "$INSTALL_DIR/"
cp    "$SCRIPT_DIR/tsconfig.json" "$INSTALL_DIR/"

# Write .env
cat > "$INSTALL_DIR/.env" <<EOF
UPTIQ_API_URL=$API_URL
UPTIQ_SERVICE_KEY=$SERVICE_KEY
UPTIQ_COMPONENT_ID=$COMPONENT_ID
UPTIQ_METRICS=$METRICS
UPTIQ_INTERVAL=$INTERVAL
UPTIQ_HTTP_CHECK_URL=$HTTP_URL
EOF
chmod 600 "$INSTALL_DIR/.env"

echo -e "${GREEN}✓ Files copied${NC}"

# Install npm dependencies
echo -e "${BOLD}Installing dependencies...${NC}"
cd "$INSTALL_DIR"
npm install --omit=dev --silent
echo -e "${GREEN}✓ Dependencies installed${NC}"

NPX_BIN="$(cd "$INSTALL_DIR" && npm bin)/tsx"
# Fallback: use globally resolved npx tsx
if [ ! -f "$NPX_BIN" ]; then
  NPX_BIN="$(command -v npx)"
  START_CMD="$NPX_BIN tsx $INSTALL_DIR/src/index.ts"
else
  START_CMD="$NPX_BIN $INSTALL_DIR/src/index.ts"
fi

# ─── Service setup ────────────────────────────────────────────────────────────
OS="$(uname -s)"

if [ "$OS" = "Linux" ] && command -v systemctl >/dev/null 2>&1; then
  # ── systemd ────────────────────────────────────────────────────────────────
  echo -e "${BOLD}Setting up systemd service...${NC}"

  NPX_PATH="$(command -v npx)"

  cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=Uptiq Monitoring Agent
Documentation=https://github.com/uptiq/uptiq
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=$INSTALL_DIR
ExecStart=$NPX_PATH tsx $INSTALL_DIR/src/index.ts
Restart=on-failure
RestartSec=10s
StandardOutput=journal
StandardError=journal
SyslogIdentifier=uptiq-agent
EnvironmentFile=$INSTALL_DIR/.env

[Install]
WantedBy=multi-user.target
EOF

  systemctl daemon-reload
  systemctl enable  "$SERVICE_NAME" --quiet
  systemctl restart "$SERVICE_NAME"

  echo -e "${GREEN}✓ systemd service enabled and started${NC}"
  echo ""
  echo -e "  ${YELLOW}Useful commands:${NC}"
  echo "    systemctl status $SERVICE_NAME"
  echo "    journalctl -u $SERVICE_NAME -f"
  echo "    systemctl stop $SERVICE_NAME"

elif [ "$OS" = "Darwin" ]; then
  # ── launchd ────────────────────────────────────────────────────────────────
  echo -e "${BOLD}Setting up launchd service...${NC}"

  PLIST="$HOME/Library/LaunchAgents/com.uptiq.agent.plist"
  NPX_PATH="$(command -v npx)"
  LOG_OUT="/tmp/uptiq-agent.log"
  LOG_ERR="/tmp/uptiq-agent.error.log"

  mkdir -p "$HOME/Library/LaunchAgents"

  cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.uptiq.agent</string>

  <key>ProgramArguments</key>
  <array>
    <string>$NPX_PATH</string>
    <string>tsx</string>
    <string>$INSTALL_DIR/src/index.ts</string>
  </array>

  <key>WorkingDirectory</key>
  <string>$INSTALL_DIR</string>

  <key>EnvironmentVariables</key>
  <dict>
    <key>UPTIQ_API_URL</key>          <string>$API_URL</string>
    <key>UPTIQ_SERVICE_KEY</key>      <string>$SERVICE_KEY</string>
    <key>UPTIQ_COMPONENT_ID</key>     <string>$COMPONENT_ID</string>
    <key>UPTIQ_METRICS</key>          <string>$METRICS</string>
    <key>UPTIQ_INTERVAL</key>         <string>$INTERVAL</string>
    <key>UPTIQ_HTTP_CHECK_URL</key>   <string>$HTTP_URL</string>
  </dict>

  <key>RunAtLoad</key>   <true/>
  <key>KeepAlive</key>   <true/>

  <key>StandardOutPath</key>  <string>$LOG_OUT</string>
  <key>StandardErrorPath</key><string>$LOG_ERR</string>
</dict>
</plist>
EOF

  # Unload first if already running
  launchctl unload "$PLIST" 2>/dev/null || true
  launchctl load   "$PLIST"

  echo -e "${GREEN}✓ launchd service loaded${NC}"
  echo ""
  echo -e "  ${YELLOW}Useful commands:${NC}"
  echo "    tail -f $LOG_OUT"
  echo "    launchctl unload $PLIST   # stop"
  echo "    launchctl load   $PLIST   # start"

else
  # ── Manual fallback ────────────────────────────────────────────────────────
  echo -e "${YELLOW}⚠ Auto-start not available on this OS.${NC}"
  echo ""
  echo "  Run the agent manually:"
  echo "    cd $INSTALL_DIR && npx tsx src/index.ts"
fi

# ─── Done ─────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}╔══════════════════════════════════════╗${NC}"
echo -e "${GREEN}${BOLD}║   Uptiq Agent installed!  ✓          ║${NC}"
echo -e "${GREEN}${BOLD}╚══════════════════════════════════════╝${NC}"
echo ""
echo "  Component : $COMPONENT_ID"
echo "  Metrics   : $METRICS"
echo "  Interval  : ${INTERVAL}s"
echo "  API       : $API_URL"
echo ""
