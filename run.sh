#!/usr/bin/env bash
# Usage: ./run.sh [smoke|load] [extra JMeter options, e.g. -Jusers=5]
set -euo pipefail
cd "$(dirname "$0")"

profile="${1:-smoke}"
config="config/$profile.properties"
if [ ! -f "$config" ]; then
  echo "Unknown profile '$profile'. Use: ./run.sh smoke  or  ./run.sh load"
  exit 2
fi

out="results/${profile}_$(date +%Y%m%d-%H%M%S)"
mkdir -p "$out"

jmeter -n -t test-plan/booking.jmx -q "$config" \
  -l "$out/results.jtl" -j "$out/jmeter.log" -e -o "$out/report" "${@:2}"

echo "Report: $out/report/index.html"
python scripts/check_results.py "$out/results.jtl"
