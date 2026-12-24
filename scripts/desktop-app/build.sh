#!/bin/bash
# Puts "Mercury 3 Nine" on the desktop as a Mac app. Run: npm run desktop-icon
# An optional folder puts it somewhere else: npm run desktop-icon -- ~/Applications
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
project=$(cd "$here/../.." && pwd)
app="${1:-$HOME/Desktop}/Mercury 3 Nine.app"
id=com.zodiacgemini.mercury3nine

[ "$(uname)" = Darwin ] || { echo "The desktop app is for Macs only." >&2; exit 1; }
xcrun --find swiftc >/dev/null 2>&1 || { echo "Apple's command line tools are missing. Run: xcode-select --install" >&2; exit 1; }
# Replace only an app this script made.
if [ -e "$app" ] && [ "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist" 2>/dev/null)" != "$id" ]; then
  echo "Something else is already at $app. Move it, then run this again." >&2
  exit 1
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
new="$work/Mercury 3 Nine.app"
resources="$new/Contents/Resources"
mkdir -p "$new/Contents/MacOS" "$resources"
cp "$here/Info.plist" "$new/Contents/Info.plist"
cp "$here/run.sh" "$resources/run.sh"
printf '%s' "$project" >"$resources/project.txt"
xcrun swiftc -O -swift-version 5 -target "$(uname -m)-apple-macos13.0" "$here/main.swift" -o "$new/Contents/MacOS/Mercury 3 Nine"

# Icon, in every size macOS asks for
mkdir "$work/app.iconset"
for size in 16 32 128 256 512; do
  sips -z $size $size "$here/icon-1024.png" --out "$work/app.iconset/icon_${size}x${size}.png" >/dev/null
  sips -z $((size * 2)) $((size * 2)) "$here/icon-1024.png" --out "$work/app.iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$work/app.iconset" -o "$resources/app.icns"
codesign --force --sign - "$new" 2>/dev/null

running=$(pgrep -f "$app/Contents/MacOS/" || true)
rm -rf "$app"
mv "$new" "$app"
echo "Made $app"
[ -z "$running" ] || echo "An older copy is still open. Quit it, then open the new one."
