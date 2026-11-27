/** Saturday + Sunday. */
export const DEFAULT_WEEKEND_DAYS = [6, 0];

const HALF_DAY_MS = 12 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date, utc) {
  return utc
    ? new Date(
        Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
      )
    : new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Next midnight — calendar arithmetic so DST days stay aligned. */
function addDays(date, days, utc) {
  return utc
    ? new Date(
        Date.UTC(
          date.getUTCFullYear(),
          date.getUTCMonth(),
          date.getUTCDate() + days
        )
      )
    : new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function isWeekendDate(date, weekendDays = DEFAULT_WEEKEND_DAYS, utc = false) {
  const day = utc ? date.getUTCDay() : date.getDay();
  return weekendDays.includes(day);
}

/**
 * Contiguous weekend spans that intersect `[domainStart, domainEnd]`, clipped
 * to the domain. Consecutive weekend days merge into one range (Sat + Sun →
 * one span; Fri + Sat locales work the same way).
 */
export function computeWeekendRanges(domainStart, domainEnd, options = {}) {
  const {
    weekendDays = DEFAULT_WEEKEND_DAYS,
    utc = false,
    align = "calendar",
    maxDays = 20_000,
  } = options;

  let lo = domainStart.getTime();
  let hi = domainEnd.getTime();
  if (!(Number.isFinite(lo) && Number.isFinite(hi))) {
    return [];
  }
  if (lo > hi) {
    [lo, hi] = [hi, lo];
  }
  if (weekendDays.length === 0 || (hi - lo) / DAY_MS > maxDays) {
    return [];
  }

  const shift = align === "centered" ? HALF_DAY_MS : 0;
  const ranges = [];
  let runStart = null;

  // Start one day early so a centered span (or a span already in progress at
  // the domain start) is still picked up.
  let day = addDays(startOfDay(new Date(lo + shift), utc), -1, utc);
  while (day.getTime() - shift <= hi) {
    const next = addDays(day, 1, utc);
    if (isWeekendDate(day, weekendDays, utc)) {
      if (runStart === null) {
        runStart = day.getTime() - shift;
      }
    } else if (runStart !== null) {
      pushClipped(ranges, runStart, day.getTime() - shift, lo, hi);
      runStart = null;
    }
    day = next;
  }
  if (runStart !== null) {
    pushClipped(ranges, runStart, day.getTime() - shift, lo, hi);
  }
  return ranges;
}

function pushClipped(
  ranges,
  start,
  end,
  lo,
  hi
) {
  const s = Math.max(start, lo);
  const e = Math.min(end, hi);
  if (e > s) {
    ranges.push({ start: new Date(s), end: new Date(e) });
  }
}

/**
 * Inclusive `[first, last]` index runs of consecutive weekend rows — for band
 * (category) scales where each row is one column. Rows with no date break a run.
 */
export function computeWeekendIndexRuns(dates, options = {}) {
  const { weekendDays = DEFAULT_WEEKEND_DAYS, utc = false } = options;
  const runs = [];
  let runStart = -1;
  dates.forEach((date, index) => {
    const weekend =
      date != null &&
      !Number.isNaN(date.getTime()) &&
      isWeekendDate(date, weekendDays, utc);
    if (weekend) {
      if (runStart < 0) {
        runStart = index;
      }
    } else if (runStart >= 0) {
      runs.push([runStart, index - 1]);
      runStart = -1;
    }
  });
  if (runStart >= 0) {
    runs.push([runStart, dates.length - 1]);
  }
  return runs;
}

const ISO_DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Coerce a user date-ish value to a valid `Date` (or `null`). Date-only ISO
 * strings (`"2024-01-06"`) parse as local midnight, not UTC, so the weekday
 * matches the calendar date.
 */
export function toValidDate(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "string") {
    const match = ISO_DATE_ONLY.exec(value.trim());
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
  }
  if (typeof value === "number" || typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

/**
 * Key of the first field in `row` holding a `Date` (or a date-only ISO string).
 * Used to find dates on band-scale (bar) charts whose context only exposes
 * category labels.
 */
export function detectDateKey(row) {
  if (!row) {
    return null;
  }
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) {
      return key;
    }
    if (typeof value === "string" && ISO_DATE_ONLY.test(value.trim())) {
      return key;
    }
  }
  return null;
}

/** Index of the first row whose date is on or after `target`; `-1` when none. */
export function firstIndexOnOrAfter(dates, target) {
  const t = target.getTime();
  return dates.findIndex((date) => date != null && date.getTime() >= t);
}
