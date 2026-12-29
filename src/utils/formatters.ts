export const parseSafeDate = (value?: string | null): Date | null => {
  if (!value || typeof value !== 'string') return null;

  // Parse YYYY-MM-DD in local time to prevent UTC timezone day-shift
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (isoDateOnly) {
    const year = Number(isoDateOnly[1]);
    const month = Number(isoDateOnly[2]) - 1;
    const day = Number(isoDateOnly[3]);
    const date = new Date(year, month, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const formatSafeDate = (value?: string | null, fallback = 'N/A'): string => {
  const date = parseSafeDate(value);
  return date ? date.toLocaleDateString() : fallback;
};

export const extractErrorMessage = (error: unknown, fallback = 'Operation failed.'): string => {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      return parsed.error;
    }
  } catch {
    // Not JSON
  }
  return raw || fallback;
};

export const escapeCsvCell = (value: unknown): string => {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula injection characters
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
};
