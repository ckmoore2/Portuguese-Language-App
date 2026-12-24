#!/bin/bash
# Lives inside the app. Finds the project and passes the command on, so most fixes don't need a rebuilt icon.
project=$(cat "$(dirname "$0")/project.txt")
if [ ! -d "$project" ]; then
  echo "The project isn't at $project any more. In Terminal, go to its new folder and run: npm run desktop-icon" >&2
  exit 1
fi
if ! ls "$project" >/dev/null 2>&1; then
  echo "macOS is blocking access to the project folder. Open System Settings, Privacy & Security, Files & Folders, and allow the Desktop folder for Mercury 3 Nine." >&2
  exit 1
fi
if [ ! -f "$project/scripts/desktop-app/server.sh" ]; then
  echo "This copy of the project doesn't have the start script. In Terminal, go to $project and switch to a branch that has scripts/desktop-app." >&2
  exit 1
fi
exec /bin/bash "$project/scripts/desktop-app/server.sh" "$1"
