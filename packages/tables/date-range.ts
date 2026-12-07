export type TableDateRange = { from?: string; to?: string };

const day = /^\d{4}-\d{2}-\d{2}$/;
const zonedTime = /^\d{4}-\d{2}-\d{2}T\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/;
const dayMs = 86_400_000;

function utcDay(value: string) {
  const result = day.test(value) ? Date.parse(`${value}T00:00:00.000Z`) : NaN;
  return Number.isFinite(result) && new Date(result).toISOString().slice(0, 10) === value ? result : NaN;
}

/** Date-only choices apply to UTC days, including both selected dates. */
export function matchesUtcDateRange(value: string, range: TableDateRange) {
  if (!range.from && !range.to) return true;
  const start = range.from ? utcDay(range.from) : -Infinity;
  const end = range.to ? utcDay(range.to) + dayMs : Infinity;
  const stamp = zonedTime.test(value) && Number.isFinite(utcDay(value.slice(0, 10))) ? Date.parse(value) : utcDay(value);
  return Number.isFinite(stamp) && stamp >= start && stamp < end;
}
