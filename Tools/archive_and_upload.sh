#!/bin/zsh
# Archive Limit for the App Store and upload it to App Store Connect.
#
# Usage:  Tools/archive_and_upload.sh <TEAM_ID> [--export-only]
#
# <TEAM_ID> is the 10-character ID of your paid Apple Developer team
# (developer.apple.com > Membership details). The Personal Team cannot upload.
# --export-only writes the .ipa to build/Export/ for upload with the Transporter
# app instead of uploading directly.
#
# Before the first run: sign into Xcode with the developer account
# (Settings > Accounts) and create the app record in App Store Connect with
# bundle ID com.patlaw.SpeedGuard.
set -euo pipefail

cd "$(dirname "$0")/.."
TEAM_ID="${1:-}"
MODE="${2:-upload}"
if [[ -z "$TEAM_ID" ]]; then
  echo "usage: $0 <TEAM_ID> [--export-only]" >&2
  exit 2
fi

if grep -q "REPLACE-ME" SpeedGuard/Models/AppInfo.swift; then
  echo "Set the privacy policy and source URLs in SpeedGuard/Models/AppInfo.swift first." >&2
  exit 1
fi

ARCHIVE=build/Limit.xcarchive
EXPORT=build/Export
OPTIONS=build/ExportOptions.plist
mkdir -p build
sed "s/TEAM_ID_PLACEHOLDER/$TEAM_ID/" Tools/ExportOptions.plist > "$OPTIONS"
if [[ "$MODE" == "--export-only" ]]; then
  /usr/libexec/PlistBuddy -c "Set :destination export" "$OPTIONS"
fi

echo "== Archiving"
xcodebuild -project SpeedGuard.xcodeproj -scheme SpeedGuard \
  -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" -derivedDataPath build/DerivedData \
  DEVELOPMENT_TEAM="$TEAM_ID" -allowProvisioningUpdates \
  archive | grep -E "error:|warning: .*SpeedGuard/|ARCHIVE (SUCCEEDED|FAILED)"

echo "== Exporting ($MODE)"
xcodebuild -exportArchive -archivePath "$ARCHIVE" \
  -exportOptionsPlist "$OPTIONS" -exportPath "$EXPORT" \
  -allowProvisioningUpdates | grep -E "error:|Upload|EXPORT (SUCCEEDED|FAILED)|\.ipa"

if [[ "$MODE" == "--export-only" ]]; then
  echo "IPA written to $EXPORT. Open it with the Transporter app to upload."
else
  echo "Uploaded. Processing takes 10 to 30 minutes; the build then appears under TestFlight in App Store Connect."
fi
