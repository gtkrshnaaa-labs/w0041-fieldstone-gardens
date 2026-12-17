#!/usr/bin/env bash
set -euo pipefail

if [ ! -r /proc/stat ] || [ ! -r /proc/meminfo ]; then
  echo "[x] /proc is unavailable. This budget detector supports Linux hosts only." >&2
  exit 1
fi

read_cpu_stat() {
  awk '/^cpu / {
    idle = $5;
    total = 0;
    for (i = 2; i <= NF; i++) total += $i;
    print idle, total;
  }' /proc/stat
}

read -r idle_before total_before <<< "$(read_cpu_stat)"
sleep 0.4
read -r idle_after total_after <<< "$(read_cpu_stat)"

total_delta=$((total_after - total_before))
idle_delta=$((idle_after - idle_before))

free_fraction=$(awk -v total="$total_delta" -v idle="$idle_delta" 'BEGIN {
  if (total <= 0) print "0";
  else printf "%.4f", idle / total;
}')

free_cores=$(awk -v cores="$(nproc)" -v fraction="$free_fraction" 'BEGIN {
  printf "%.2f", cores * fraction;
}')

if awk -v cores="$free_cores" 'BEGIN { exit !(cores < 0.5) }'; then
  echo "[x] Only ${free_cores} CPU cores are free. Close heavy workloads and retry." >&2
  exit 1
fi

budget_cores=$(awk -v cores="$free_cores" 'BEGIN {
  budget = cores * 0.5;
  if (budget < 0.25) budget = 0.25;
  printf "%.2f", budget;
}')

mem_available_mb=$(( $(awk '/^MemAvailable:/ { print $2 }' /proc/meminfo) / 1024 ))

if [ "$mem_available_mb" -lt 1024 ]; then
  echo "[x] Only ${mem_available_mb}MB of RAM is available. At least 1024MB is required." >&2
  exit 1
fi

budget_mem_mb=$((mem_available_mb / 2))

if [ "$budget_mem_mb" -lt 128 ]; then
  echo "[x] Computed memory budget ${budget_mem_mb}MB is below the 128MB safety floor." >&2
  exit 1
fi

export CONTAINER_CPUS="$budget_cores"
export CONTAINER_MEM_MB="$budget_mem_mb"

echo "[OK] Host headroom: ${free_cores} free cores, ${mem_available_mb}MB available RAM"
echo "[OK] Container cap: ${CONTAINER_CPUS} CPUs, ${CONTAINER_MEM_MB}MB RAM (50% of free capacity)"
