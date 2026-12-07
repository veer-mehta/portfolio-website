#!/bin/sh
# Runs from nginx's /docker-entrypoint.d/ and rewrites the footer's host stats every 60s.
# /proc and /sys inside a container report the host's uptime, load, memory and temperature.
OUT=${STATUS_OUT:-/var/lib/status/status.json}
mkdir -p "$(dirname "$OUT")"

or_null() { if [ -n "$1" ]; then printf '%s' "$1"; else printf 'null'; fi; }

snapshot() {
  uptime=$(awk '{ printf "%d", $1 }' /proc/uptime 2>/dev/null)
  load=$(awk '{ print $1 }' /proc/loadavg 2>/dev/null)
  mem=$(awk '/^MemTotal:/ { t = $2 } /^MemAvailable:/ { a = $2 } END { if (t && a) printf "%.2f", 1 - a / t }' /proc/meminfo 2>/dev/null)
  temp=$(cat /sys/class/thermal/thermal_zone*/temp 2>/dev/null | awk '$1 > m { m = $1 } END { if (m > 0) printf "%d", m / 1000 + 0.5 }')
  kernel=$(cat /proc/sys/kernel/osrelease 2>/dev/null)
  [ -n "$kernel" ] && kernel="\"$kernel\""
  printf '{"uptimeSeconds":%s,"load1":%s,"memUsed":%s,"tempC":%s,"kernel":%s}\n' \
    "$(or_null "$uptime")" "$(or_null "$load")" "$(or_null "$mem")" "$(or_null "$temp")" "$(or_null "$kernel")"
}

# Write then rename so nginx never serves a half-written file.
while :; do
  snapshot > "$OUT.tmp" && mv "$OUT.tmp" "$OUT"
  sleep 60
done &
