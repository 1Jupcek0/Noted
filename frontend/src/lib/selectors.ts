import type { Project, Report, ReportPeriod, Task } from '../types';
import { addDays, dueDateKey, toDateKey } from './dates';

/** Úkoly jednoho sloupce (swimlane), seřazené podle pořadí. */
export function tasksInLane(tasks: Task[], projectId: string | null, lane: string): Task[] {
  return tasks
    .filter((t) => t.projectId === projectId && t.swimlane === lane)
    .sort((a, b) => a.order - b.order);
}

/** Procento splněných úkolů projektu; null = projekt nemá žádné úkoly (prstenec se nezobrazuje). */
export function projectProgress(tasks: Task[], projectId: string): number | null {
  const own = tasks.filter((t) => t.projectId === projectId);
  if (own.length === 0) return null;
  return Math.round((own.filter((t) => t.done).length / own.length) * 100);
}

/**
 * Přesune úkol do sloupce na danou pozici a přečísluje pořadí v dotčených sloupcích.
 * Čistá funkce – nemění vstup.
 */
export function moveTask(tasks: Task[], taskId: string, lane: string, index: number): Task[] {
  const moving = tasks.find((t) => t.id === taskId);
  if (!moving) return tasks;
  const target = tasks
    .filter((t) => t.projectId === moving.projectId && t.swimlane === lane && t.id !== taskId)
    .sort((a, b) => a.order - b.order);
  const at = Math.max(0, Math.min(index, target.length));
  target.splice(at, 0, { ...moving, swimlane: lane });
  const newOrder = new Map(target.map((t, i) => [t.id, i]));
  const now = new Date().toISOString();
  return tasks.map((t) => {
    if (t.id === taskId) return { ...t, swimlane: lane, order: newOrder.get(t.id) ?? 0, updatedAt: now };
    if (t.projectId === moving.projectId && t.swimlane === lane) return { ...t, order: newOrder.get(t.id) ?? t.order };
    return t;
  });
}

const periodStart = (period: ReportPeriod, now: Date): string | null => {
  if (period === 'week') return toDateKey(addDays(now, -7));
  if (period === 'month') return toDateKey(addDays(now, -30));
  return null;
};

export interface ReportRow {
  label: string;
  value: number;
  color: string;
}

export interface ReportData {
  rows: ReportRow[];
  total: number;
  doneRate: number;
}

const PRIORITY_LABEL = { high: 'Vysoká', medium: 'Střední', low: 'Nízká' } as const;
const PRIORITY_COLOR = { high: '#ef5b52', medium: '#f5a524', low: '#16a34a' } as const;

export function buildReport(
  report: Pick<Report, 'kind' | 'period'>,
  tasks: Task[],
  projects: Project[],
  now: Date = new Date(),
): ReportData {
  const from = periodStart(report.period, now);
  const scoped = from ? tasks.filter((t) => t.createdAt.slice(0, 10) >= from || (t.dueAt && dueDateKey(t.dueAt) >= from)) : tasks;
  const total = scoped.length;
  const doneRate = total === 0 ? 0 : Math.round((scoped.filter((t) => t.done).length / total) * 100);
  let rows: ReportRow[];
  if (report.kind === 'status') {
    rows = [
      { label: 'Splněno', value: scoped.filter((t) => t.done).length, color: '#16a34a' },
      { label: 'Nesplněno', value: scoped.filter((t) => !t.done).length, color: '#6366f1' },
    ];
  } else if (report.kind === 'priority') {
    rows = (['high', 'medium', 'low'] as const).map((p) => ({
      label: PRIORITY_LABEL[p],
      value: scoped.filter((t) => t.priority === p).length,
      color: PRIORITY_COLOR[p],
    }));
  } else {
    rows = [
      { label: 'Schránka', value: scoped.filter((t) => t.projectId === null).length, color: '#9ba1b3' },
      ...projects.map((p) => ({
        label: p.name,
        value: scoped.filter((t) => t.projectId === p.id).length,
        color: p.color,
      })),
    ];
  }
  return { rows, total, doneRate };
}

export interface SearchHit {
  kind: 'task' | 'project';
  id: string;
  title: string;
  subtitle: string;
}

/** Fulltext bez ohledu na diakritiku a velikost písmen. */
export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function search(query: string, tasks: Task[], projects: Project[]): SearchHit[] {
  const q = normalize(query.trim());
  if (!q) return [];
  const projectName = (id: string | null) => projects.find((p) => p.id === id)?.name ?? 'Schránka';
  const hits: SearchHit[] = [];
  for (const p of projects) {
    if (normalize(`${p.name} ${p.description}`).includes(q)) {
      hits.push({ kind: 'project', id: p.id, title: p.name, subtitle: 'Projekt' });
    }
  }
  for (const t of tasks) {
    if (normalize(`${t.title} ${t.description}`).includes(q)) {
      hits.push({ kind: 'task', id: t.id, title: t.title, subtitle: projectName(t.projectId) });
    }
  }
  return hits;
}
