const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Monday-based week start. */
export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const offset = (d.getDay() + 6) % 7;
  return addDays(d, -offset);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatDate(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDate(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatTime(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const h = d.getHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
}

export function formatDateTime(input: Date | string): string {
  return `${formatDate(input)}, ${formatTime(input)}`;
}

export function formatWeekday(date: Date): string {
  return DAYS[date.getDay()];
}

export function formatMonth(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`;
}

export function formatHour(hour: number): string {
  return `${hour % 12 === 0 ? 12 : hour % 12}${hour < 12 ? 'a' : 'p'}`;
}

export function relativeDay(input: Date | string, now = new Date()): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const diff = Math.round((startOfDay(now).getTime() - startOfDay(d).getTime()) / DAY_MS);
  if (diff === 0) return `Today, ${formatTime(d)}`;
  if (diff === 1) return `Yesterday, ${formatTime(d)}`;
  return formatDateTime(d);
}

export type DateRangePreset = 'today' | 'yesterday' | 'last7' | 'last30' | 'thisMonth' | 'last90';

export interface DateRange {
  preset: DateRangePreset;
  label: string;
  start: Date;
  end: Date;
}

export const DATE_RANGE_PRESETS: { value: DateRangePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'last90', label: 'Last 90 days' },
];

export function getDateRange(preset: DateRangePreset, now = new Date()): DateRange {
  const label = DATE_RANGE_PRESETS.find((p) => p.value === preset)?.label ?? '';
  const today = startOfDay(now);
  switch (preset) {
    case 'today':
      return { preset, label, start: today, end: endOfDay(now) };
    case 'yesterday':
      return { preset, label, start: addDays(today, -1), end: endOfDay(addDays(today, -1)) };
    case 'last7':
      return { preset, label, start: addDays(today, -6), end: endOfDay(now) };
    case 'last30':
      return { preset, label, start: addDays(today, -29), end: endOfDay(now) };
    case 'thisMonth':
      return { preset, label, start: startOfMonth(now), end: endOfDay(now) };
    case 'last90':
      return { preset, label, start: addDays(today, -89), end: endOfDay(now) };
  }
}

export function isWithin(iso: string, range: Pick<DateRange, 'start' | 'end'>): boolean {
  const t = new Date(iso).getTime();
  return t >= range.start.getTime() && t <= range.end.getTime();
}

export function daysInRange(range: Pick<DateRange, 'start' | 'end'>): Date[] {
  const days: Date[] = [];
  for (let d = startOfDay(range.start); d.getTime() <= range.end.getTime(); d = addDays(d, 1)) {
    days.push(d);
  }
  return days;
}
