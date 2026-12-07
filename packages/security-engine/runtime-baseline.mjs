import { memoryIndicators } from './baselines.mjs';

export function validateRuntimeBaseline(value) {
  if (!value || !Number.isFinite(value.maxOneMinuteLoad) || value.maxOneMinuteLoad < 0 ||
    !Number.isFinite(value.minAvailableMemoryPercent) || value.minAvailableMemoryPercent < 0 ||
    value.minAvailableMemoryPercent > 100) throw new Error('Supply approved local runtime thresholds.');
  return { maxOneMinuteLoad: value.maxOneMinuteLoad, minAvailableMemoryPercent: value.minAvailableMemoryPercent };
}

export async function inspectSystemHealth(baseline, read, signal) {
  const [load, uptime, memory] = await Promise.all(
    ['/proc/loadavg', '/proc/uptime', '/proc/meminfo'].map((file) => read(file, signal)),
  );
  const oneMinuteLoad = Number.parseFloat(load);
  const uptimeSeconds = Number.parseFloat(uptime);
  const total = Number(/^MemTotal:\s+(\d+) kB$/m.exec(memory)?.[1]);
  const available = Number(/^MemAvailable:\s+(\d+) kB$/m.exec(memory)?.[1]);
  if (!Number.isFinite(oneMinuteLoad) || oneMinuteLoad < 0 || !Number.isFinite(uptimeSeconds) || uptimeSeconds < 0 ||
    !Number.isSafeInteger(total) || total <= 0 || !Number.isSafeInteger(available) || available < 0 ||
    available > total) return undefined;
  const availableMemoryPercent = available / total * 100;
  const loadAboveBaseline = oneMinuteLoad > baseline.maxOneMinuteLoad;
  const memoryBelowBaseline = availableMemoryPercent < baseline.minAvailableMemoryPercent;
  const evidence = { oneMinuteLoad, uptimeSeconds: Math.floor(uptimeSeconds), availableMemoryPercent: Math.round(availableMemoryPercent),
    loadAboveBaseline, memoryBelowBaseline };
  return { review: loadAboveBaseline || memoryBelowBaseline, evidence };
}


export async function inspectRuntimeBaseline(baseline, read, signal) {
  const [health, maps] = await Promise.all([inspectSystemHealth(baseline, read, signal), read('/proc/self/maps', signal)]);
  const mapping = memoryIndicators(maps);
  if (!health || !mapping) return undefined;
  return { review: health.review || mapping.executableAnonymous > 0 || mapping.executableDeleted > 0,
    evidence: { ...health.evidence, ...mapping } };
}
