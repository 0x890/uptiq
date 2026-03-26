import * as os from 'os';
import { execSync } from 'child_process';

// ─── CPU ─────────────────────────────────────────────────────────────────────
// Requires two snapshots to calculate the delta.

function cpuSnapshot() {
  let idle = 0, total = 0;
  for (const cpu of os.cpus()) {
    for (const t of Object.keys(cpu.times) as Array<keyof typeof cpu.times>) {
      total += cpu.times[t];
    }
    idle += cpu.times.idle;
  }
  return { idle, total };
}

let _prev = cpuSnapshot();

export function cpuUsage(): number {
  const cur = cpuSnapshot();
  const idleDiff  = cur.idle  - _prev.idle;
  const totalDiff = cur.total - _prev.total;
  _prev = cur;
  if (totalDiff === 0) return 0;
  return Math.round((1 - idleDiff / totalDiff) * 1000) / 10;
}

// ─── Memory ──────────────────────────────────────────────────────────────────
// On macOS, os.freemem() only counts truly unused pages — it ignores compressed
// and inactive memory that macOS can reclaim, making usage look ~99% even when
// Activity Monitor shows 60-70%. We use vm_stat to match Activity Monitor.

export function memoryUsage(): number {
  if (os.platform() === 'darwin') {
    try {
      const vmstat = execSync('vm_stat', { encoding: 'utf8' });
      const lines = vmstat.split('\n');

      const pageSizeMatch = vmstat.match(/page size of (\d+) bytes/);
      const pageSize = pageSizeMatch ? parseInt(pageSizeMatch[1]) : 16384;

      function pages(key: string): number {
        const line = lines.find(l => l.includes(key));
        if (!line) return 0;
        const m = line.match(/(\d+)/);
        return m ? parseInt(m[1]) : 0;
      }

      const wired    = pages('Pages wired down');
      const active   = pages('Pages active');
      const occupied = pages('Pages occupied by compressor');
      // Matches Activity Monitor: App Memory + Wired Memory + Compressed
      const usedBytes = (wired + active + occupied) * pageSize;
      const total = os.totalmem();

      return Math.min(100, Math.round((usedBytes / total) * 1000) / 10);
    } catch {
      // fall through to generic
    }
  }

  // Linux / fallback
  const total = os.totalmem();
  const free  = os.freemem();
  return Math.round(((total - free) / total) * 1000) / 10;
}

// ─── Disk ────────────────────────────────────────────────────────────────────
// Use used/(used+available) blocks instead of the "Use%" column. On macOS,
// df's "Used" column includes APFS snapshots which inflates the number; the
// available blocks reflect what you can actually write, giving a cleaner ratio.

export function diskUsage(): number {
  try {
    const out = execSync("df -k / | tail -1 | awk '{print $3, $4}'", { encoding: 'utf8' }).trim();
    const [used, avail] = out.split(/\s+/).map(Number);
    if (!used || !avail) return 0;
    return Math.round((used / (used + avail)) * 1000) / 10;
  } catch {
    return 0;
  }
}

// ─── HTTP health check ────────────────────────────────────────────────────────

export async function httpCheck(url: string): Promise<{ responseTime: number; errorRate: number }> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return { responseTime: Date.now() - start, errorRate: res.ok ? 0 : 100 };
  } catch {
    return { responseTime: Date.now() - start, errorRate: 100 };
  }
}
