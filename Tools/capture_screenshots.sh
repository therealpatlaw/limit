#!/bin/zsh
# Capture App Store screenshots for the "iPhone with Dynamic Island (medium display)" slot (1206 x 2622) from the iPhone 18 Pro simulator.
# Usage: Tools/capture_screenshots.sh   (builds for the simulator first)
set -euo pipefail
cd "$(dirname "$0")/.."

DEVICE="iPhone 18 Pro"
UDID=$(xcrun simctl list devices available | grep "$DEVICE (" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
BUNDLE=com.patlaw.SpeedGuard
OUT=Store/screenshots
mkdir -p "$OUT"

xcodebuild -project SpeedGuard.xcodeproj -scheme SpeedGuard \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build/DerivedData \
  CODE_SIGNING_ALLOWED=NO build | grep -E "error:|BUILD (SUCCEEDED|FAILED)"
APP=$(find build/DerivedData/Build/Products -name SpeedGuard.app -path "*iphonesimulator*" | head -1)

xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl status_bar "$UDID" override --time "9:41" --batteryState charged --batteryLevel 100 --cellularMode active --cellularBars 4 --wifiBars 3
xcrun simctl install "$UDID" "$APP"
xcrun simctl privacy "$UDID" grant location-always "$BUNDLE"

shot() { xcrun simctl io "$UDID" screenshot --type=png "$OUT/$1.png" >/dev/null 2>&1; echo "  $1"; }
relaunch() { xcrun simctl terminate "$UDID" "$BUNDLE" 2>/dev/null || true; xcrun simctl launch "$UDID" "$BUNDLE" "$@" >/dev/null; sleep 2.5; }

# ECP eastbound between Tanjong Rhu and Fort Road: posted 90 km/h.
ECP=(1.29590,103.88597 1.29566,103.89131 1.29568,103.89270 1.29593,103.89408 1.29665,103.89608)

echo "Capturing to $OUT"
xcrun simctl location "$UDID" clear 2>/dev/null || true
relaunch
shot 01-idle

relaunch --autostart
xcrun simctl location "$UDID" start --speed=20.8 --interval=1 "${ECP[@]}"   # 75 km/h, under 90
sleep 7; shot 02-driving

xcrun simctl location "$UDID" start --speed=24.0 --interval=1 "${ECP[@]}"   # 86 km/h, amber band
sleep 7; shot 03-near

xcrun simctl location "$UDID" start --speed=27.5 --interval=1 "${ECP[@]}"   # 99 km/h, over
sleep 7; shot 04-over
xcrun simctl location "$UDID" clear

relaunch --settings
sleep 1; shot 05-settings

xcrun simctl status_bar "$UDID" clear
sips -g pixelWidth -g pixelHeight "$OUT/01-idle.png"
