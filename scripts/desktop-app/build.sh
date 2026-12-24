#!/bin/bash
# Puts "Mercury 3 Nine" on the desktop as a Mac app. Run: npm run desktop-icon
# An optional folder puts it somewhere else: npm run desktop-icon -- ~/Applications
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
project=$(cd "$here/../.." && pwd)
app="${1:-$HOME/Desktop}/Mercury 3 Nine.app"
id=com.zodiacgemini.mercury3nine

[ "$(uname)" = Darwin ] || { echo "The desktop icon is for Macs only." >&2; exit 1; }
# Replace only an app this script made.
if [ -e "$app" ] && [ "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist" 2>/dev/null)" != "$id" ]; then
  echo "Something else is already at $app. Move it, then run this again." >&2
  exit 1
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
new="$work/Mercury 3 Nine.app"
osacompile -s -o "$new" "$here/launcher.applescript"
resources="$new/Contents/Resources"
cp "$here/run.sh" "$resources/run.sh"
printf '%s' "$project" >"$resources/project.txt"

# Icon, in every size macOS asks for
mkdir "$work/app.iconset"
for size in 16 32 128 256 512; do
  sips -z $size $size "$here/icon-1024.png" --out "$work/app.iconset/icon_${size}x${size}.png" >/dev/null
  sips -z $((size * 2)) $((size * 2)) "$here/icon-1024.png" --out "$work/app.iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$work/app.iconset" -o "$resources/applet.icns"
rm -f "$resources/Assets.car" # Otherwise macOS shows the default script icon

info="$new/Contents/Info.plist"
plutil -remove CFBundleIconName "$info" 2>/dev/null || true
plutil -replace CFBundleIdentifier -string "$id" "$info"
plutil -replace CFBundleName -string "Mercury 3 Nine" "$info"
plutil -replace NSDesktopFolderUsageDescription -string "The app's files are in a folder on your desktop." "$info"
# A script app saves its variables into itself, which would break the signature and bring back the permission question.
chmod a-w "$resources/Scripts/main.scpt"
codesign --force --deep --sign - "$new" 2>/dev/null

rm -rf "$app"
mv "$new" "$app"
touch "$app"
echo "Made $app"
