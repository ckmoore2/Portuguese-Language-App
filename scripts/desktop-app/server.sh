#!/bin/bash
# Starts, checks and stops the local server for the desktop icon. Usage: server.sh start|status|stop
# "status" prints "ready <address>", "starting", "testing" (the browser tests have it) or "stopped".
# Messages on stderr are shown to the person who clicked.
set -u
cd "$(dirname "$0")/../.." || exit 1

STATE=.data/desktop
LOG=$STATE/server.log
PID_FILE=$STATE/server.pid
LOCK=.next/dev/lock # Next writes its process id and port here, and allows one development server per folder.
TEST_PORT=3100      # The browser tests' default port. They use a separate test learner.

fail() { echo "$1" >&2; exit 1; }
alive() { [ -n "$1" ] && kill -0 "$1" 2>/dev/null; }
from_lock() { sed -n "s/.*\"$1\":\([0-9][0-9]*\).*/\1/p" "$LOCK" 2>/dev/null; }
is_next() { ps -p "$1" -o command= 2>/dev/null | grep -q "next"; }

# The server this icon started, if it is still running. A process id can be reused, so check what it is.
own_pid() {
  local pid
  pid=$(cat "$PID_FILE" 2>/dev/null)
  alive "$pid" && is_next "$pid" && echo "$pid"
}

# The port of any development server running from this folder, whoever started it.
running_port() {
  local pid
  pid=$(from_lock pid)
  alive "$pid" && is_next "$pid" && from_lock port
}

port_is_free() { ! nc -z -G 1 127.0.0.1 "$1" 2>/dev/null && ! nc -z -G 1 ::1 "$1" 2>/dev/null; }

# Apps opened from the desktop don't get the terminal's PATH.
find_node() {
  local candidate
  for candidate in /opt/homebrew/bin/node /usr/local/bin/node; do
    [ -x "$candidate" ] && echo "$candidate" && return
  done
  /bin/zsh -lic 'command -v node' 2>/dev/null </dev/null | grep '^/' | tail -1
}

status() {
  local port
  port=$(running_port)
  if [ "$port" = "$TEST_PORT" ]; then
    echo "testing"
  elif [ -n "$port" ] && curl -fsS -m 20 "http://localhost:$port/manifest.webmanifest" 2>/dev/null | grep -q "Mercury 3 Nine"; then
    echo "ready http://localhost:$port"
  elif [ -n "$port" ] || [ -n "$(own_pid)" ]; then
    echo "starting"
  else
    echo "stopped"
  fi
}

start() {
  local node port
  [ "$(running_port)" = "$TEST_PORT" ] && fail "The browser tests are using the app right now. Try again when they finish."
  [ -n "$(running_port)" ] || [ -n "$(own_pid)" ] && return
  [ -f node_modules/next/dist/bin/next ] || fail "The app's packages aren't installed. In Terminal, go to $PWD and run: npm install"
  node=$(find_node)
  [ -n "$node" ] || fail "Node.js isn't installed. Get it from nodejs.org, then try again."
  for port in 3000 3001 3002 3003 3004 3005 ""; do
    [ -n "$port" ] || fail "Ports 3000 to 3005 are all in use. Quit another local website, then try again."
    port_is_free "$port" && break
  done

  mkdir -p "$STATE"
  PATH="$(dirname "$node"):$PATH"
  export PATH
  set -m # Gives the server its own process group, so "stop" reaches everything it starts.
  # 127.0.0.1 keeps it off the local network: local mode has no login.
  "$node" node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port "$port" >"$LOG" 2>&1 </dev/null &
  echo $! >"$PID_FILE"
}

# Stops only a server this icon started. One started in a terminal is left alone.
stop() {
  local pid signal
  pid=$(own_pid)
  if [ -n "$pid" ]; then
    for signal in INT TERM KILL; do
      kill -"$signal" -- "-$pid" 2>/dev/null
      for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
        kill -0 -- "-$pid" 2>/dev/null || break 2
        sleep 0.2
      done
    done
  fi
  rm -f "$PID_FILE"
}

case "${1:-}" in
  start | status | stop) "$1" ;;
  *) fail "Usage: server.sh start|status|stop" ;;
esac
