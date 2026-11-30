#!/usr/bin/env bash
# Publishes <name>.local for this Pi over mDNS, alongside its own hostname, so Papershow opens at
# http://paper.local. Run by papershow-name.service.
set -euo pipefail

name=$1
# The address the Pi reaches the network from: the LAN one, not Tailscale's or a container's.
read_address() {
  local route
  route=$(ip -4 route get 1.1.1.1) || return 1
  [[ $route =~ [[:space:]]src[[:space:]]+([0-9.]+) ]] || return 1
  address=${BASH_REMATCH[1]}
}

if ! read_address; then
  echo "No network address yet." >&2
  exit 1
fi
published=$address
avahi-publish -a -R "$name.local" "$published" &

# When either child exits, systemd cleans up the other and restarts the service.
# Keep the same publication alive across checks while the address is unchanged.
(
  while sleep 60; do
    read_address || exit 1
    [ "$address" = "$published" ] || exit 0
  done
) &
wait -n
