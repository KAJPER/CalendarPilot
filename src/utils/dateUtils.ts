import { format, parse, isValid, startOfDay, endOfDay, addDays, subDays, differenceInDays, differenceInHours, differenceInMinutes } from 'date-fns';

/**
 * Format a date for display
 */
export const formatDate = (date: Date, formatString: string = 'MMM d, yyyy'): string => {
  if (!isValid(date)) return '';
  return format(date, formatString);
};

/**
 * Format time for display
 */
export const formatTime = (date: Date, format12Hour: boolean = true): string => {
  if (!isValid(date)) return '';
  return format(date, format12Hour ? 'h:mm a' : 'HH:mm');
};

/**
 * Format date and time together
 */
export const formatDateTime = (date: Date, format12Hour: boolean = true): string => {
  if (!isValid(date)) return '';
  const timeFormat = format12Hour ? 'h:mm a' : 'HH:mm';
  return format(date, `MMM d, yyyy 'at' ${timeFormat}`);
};

/**
 * Parse a date string safely
 */
export const parseDate = (dateString: string, formatString?: string): Date | null => {
  try {
    if (formatString) {
      const parsed = parse(dateString, formatString, new Date());
      return isValid(parsed) ? parsed : null;
    }
    const parsed = new Date(dateString);
    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * Get relative time string (e.g., "2 hours ago", "in 3 days")
 */
export const getRelativeTime = (date: Date): string => {
  if (!isValid(date)) return '';

  const now = new Date();
  const diffInMinutes = differenceInMinutes(date, now);
  const diffInHours = differenceInHours(date, now);
  const diffInDays = differenceInDays(date, now);

  // Future dates
  if (diffInMinutes > 0) {
    if (diffInMinutes < 60) {
      return diffInMinutes === 1 ? 'in 1 minute' : `in ${diffInMinutes} minutes`;
    }
    if (diffInHours < 24) {
      return diffInHours === 1 ? 'in 1 hour' : `in ${diffInHours} hours`;
    }
    if (diffInDays < 7) {
      return diffInDays === 1 ? 'tomorrow' : `in ${diffInDays} days`;
    }
    return formatDate(date);
  }

  // Past dates
  const absDiffInMinutes = Math.abs(diffInMinutes);
  const absDiffInHours = Math.abs(diffInHours);
  const absDiffInDays = Math.abs(diffInDays);

  if (absDiffInMinutes < 1) {
    return 'just now';
  }
  if (absDiffInMinutes < 60) {
    return absDiffInMinutes === 1 ? '1 minute ago' : `${absDiffInMinutes} minutes ago`;
  }
  if (absDiffInHours < 24) {
    return absDiffInHours === 1 ? '1 hour ago' : `${absDiffInHours} hours ago`;
  }
  if (absDiffInDays < 7) {
    return absDiffInDays === 1 ? 'yesterday' : `${absDiffInDays} days ago`;
  }
  return formatDate(date);
};

/**
 * Check if a date is today
 */
export const isToday = (date: Date): boolean => {
  if (!isValid(date)) return false;
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

/**
 * Check if a date is tomorrow
 */
export const isTomorrow = (date: Date): boolean => {
  if (!isValid(date)) return false;
  const tomorrow = addDays(new Date(), 1);
  return date.toDateString() === tomorrow.toDateString();
};

/**
 * Check if a date is yesterday
 */
export const isYesterday = (date: Date): boolean => {
  if (!isValid(date)) return false;
  const yesterday = subDays(new Date(), 1);
  return date.toDateString() === yesterday.toDateString();
};

/**
 * Get the start of day for a date
 */
export const getStartOfDay = (date: Date): Date => {
  return startOfDay(date);
};

/**
 * Get the end of day for a date
 */
export const getEndOfDay = (date: Date): Date => {
  return endOfDay(date);
};

/**
 * Calculate duration between two dates
 */
export const getDuration = (start: Date, end: Date): {
  hours: number;
  minutes: number;
  totalMinutes: number;
  formatted: string;
} => {
  if (!isValid(start) || !isValid(end)) {
    return { hours: 0, minutes: 0, totalMinutes: 0, formatted: '0m' };
  }

  const totalMinutes = differenceInMinutes(end, start);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let formatted = '';
  if (hours > 0) {
    formatted += `${hours}h`;
    if (minutes > 0) {
      formatted += ` ${minutes}m`;
    }
  } else {
    formatted = `${minutes}m`;
  }

  return {
    hours,
    minutes,
    totalMinutes,
    formatted,
  };
};

/**
 * Check if two date ranges overlap
 */
export const doDateRangesOverlap = (
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean => {
  return start1 < end2 && end1 > start2;
};

/**
 * Round time to nearest interval (e.g., 15 minutes)
 */
export const roundToNearestInterval = (date: Date, intervalMinutes: number = 15): Date => {
  const ms = 1000 * 60 * intervalMinutes;
  return new Date(Math.round(date.getTime() / ms) * ms);
};

/**
 * Convert date to datetime-local input format
 */
export const toDateTimeLocalString = (date: Date): string => {
  if (!isValid(date)) return '';
  return format(date, "yyyy-MM-dd'T'HH:mm");
};

/**
 * Convert date to date input format
 */
export const toDateString = (date: Date): string => {
  if (!isValid(date)) return '';
  return format(date, 'yyyy-MM-dd');
};

/**
 * Get business days between two dates (excluding weekends)
 */
export const getBusinessDaysBetween = (start: Date, end: Date): number => {
  let count = 0;
  let current = new Date(start);

  while (current <= end) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Not Sunday (0) or Saturday (6)
      count++;
    }
    current = addDays(current, 1);
  }

  return count;
};

/**
 * Get time zones
 */
export const getTimeZone = (): string => {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
};

/**
 * Format date for a specific timezone
 */
export const formatDateForTimezone = (date: Date, timezone: string): string => {
  if (!isValid(date)) return '';
  
  return new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
};