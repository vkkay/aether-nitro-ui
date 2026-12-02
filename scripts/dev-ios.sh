#!/usr/bin/env bash
set -euo pipefail

PORT="${NITRO_DEV_PORT:-8081}"
LAN_IP=$(hostname -I | awk '{print $1}')

echo "============================================================"
echo "  Aether NitroUI · Linux -> iPhone / Android 秒级热重载服务"
echo "  局域网地址: http://${LAN_IP}:${PORT}"
echo "  mDNS 广播:  Aether-NitroUI (_nitroui._tcp)"
echo "  提示: 打开 iPhone Debug App，在 Nearby 列表点击 Aether-NitroUI"
echo "============================================================"

AVAHI_PID=""
cleanup() {
  if [ -n "$AVAHI_PID" ] && kill -0 "$AVAHI_PID" 2>/dev/null; then
    kill "$AVAHI_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

if command -v avahi-publish-service >/dev/null 2>&1; then
  avahi-publish-service "Aether-NitroUI" _nitroui._tcp "$PORT" >/dev/null 2>&1 &
  AVAHI_PID=$!
fi

exec bun run start
