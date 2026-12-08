const pad = (n: number) => String(n).padStart(2, '0');

export const toDateKey = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const toLocalDateTime = (d: Date): string => `${toDateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function parseDue(due: string): Date {
  // "YYYY-MM-DD" chceme brát jako lokální půlnoc, ne UTC
  return due.length <= 10 ? new Date(`${due}T00:00:00`) : new Date(due);
}

export const dueDateKey = (due: string): string => due.slice(0, 10);
export const dueTime = (due: string): string => (due.length > 10 ? due.slice(11, 16) : '');

export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (r.getDay() + 6) % 7; // pondělí = 0
  r.setDate(r.getDate() - day);
  return r;
}

export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const isSameDay = (a: Date, b: Date): boolean => toDateKey(a) === toDateKey(b);

export const WEEKDAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
export const MONTHS = [
  'Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen',
  'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec',
];

export function formatDue(due: string | null, allDay: boolean): string {
  if (!due) return '';
  const d = parseDue(due);
  const date = `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
  return allDay || due.length <= 10 ? date : `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Matice dní pro měsíční mřížku (6 týdnů × 7 dní, začíná pondělím). */
export function monthMatrix(year: number, month: number): Date[] {
  const start = startOfWeek(new Date(year, month, 1));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}
