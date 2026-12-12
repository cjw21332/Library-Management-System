import { differenceInCalendarDays, format } from 'date-fns';

// The API sends MySQL DATETIME ("2026-12-12 10:00:00", library local time).
export const parseDate = (s: string) => new Date(s.replace(' ', 'T'));
export const fmtDate = (s: string) => format(parseDate(s), 'MMM d, yyyy');
export const fmtTime = (s: string) => format(parseDate(s), 'h:mm a');
export const fmtDateTime = (s: string) => format(parseDate(s), 'EEE, MMM d · h:mm a');

export function dueLabel(due: string): { text: string; tone: 'red' | 'amber' | 'green' } {
  const d = parseDate(due);
  const days = differenceInCalendarDays(d, new Date());
  if (d < new Date()) return { text: `Overdue by ${Math.max(1, -days)} day${-days > 1 ? 's' : ''}`, tone: 'red' };
  if (days === 0) return { text: 'Due today', tone: 'amber' };
  if (days <= 3) return { text: `Due in ${days} day${days === 1 ? '' : 's'}`, tone: 'amber' };
  return { text: `Due in ${days} days`, tone: 'green' };
}

export const fullName = (u: { first_name: string; middle_name?: string | null; last_name: string }) =>
  [u.first_name, u.middle_name, u.last_name].filter(Boolean).join(' ');

export const STUDENT_ID = /^\d{2}-\d{4}$/;

// Auto-insert the dash so "230001" becomes "23-0001".
export const formatStudentId = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 6);
  return d.length > 2 ? `${d.slice(0, 2)}-${d.slice(2)}` : d;
};
