import type { Project, Report, Task } from '../types';
import { addDays, toDateKey, toLocalDateTime } from './dates';
import { uid } from './id';

export const INBOX_DEFAULT_LANES = ['Co nejdříve', 'Tento týden'];
export const PROJECT_DEFAULT_LANES = ['K udělání', 'Rozpracováno', 'Hotovo'];

export interface UserData {
  tasks: Task[];
  projects: Project[];
  reports: Report[];
  inboxLanes: string[];
}

export const emptyData = (): UserData => ({
  tasks: [],
  projects: [],
  reports: [],
  inboxLanes: [...INBOX_DEFAULT_LANES],
});

const mk = (p: Partial<Task> & Pick<Task, 'title'>, order: number): Task => {
  const now = new Date().toISOString();
  return {
    id: uid(),
    description: '',
    done: false,
    type: 'once',
    priority: 'medium',
    projectId: null,
    swimlane: INBOX_DEFAULT_LANES[0],
    order,
    dueAt: null,
    allDay: false,
    createdAt: now,
    updatedAt: now,
    ...p,
  };
};

/** Ukázková data pro nově založený účet. */
export function seedData(now: Date = new Date()): UserData {
  const school: Project = {
    id: uid(), name: 'Škola', description: 'Semestrální práce a zkoušky', status: 'active',
    favorite: true, color: '#6366f1', swimlanes: [...PROJECT_DEFAULT_LANES], createdAt: now.toISOString(),
  };
  const home: Project = {
    id: uid(), name: 'Domácnost', description: 'Nákupy a úklid', status: 'planned',
    favorite: false, color: '#16a34a', swimlanes: [...PROJECT_DEFAULT_LANES], createdAt: now.toISOString(),
  };
  const at = (days: number, h: number) => toLocalDateTime(new Date(addDays(now, days).setHours(h, 0, 0, 0)));
  const tasks: Task[] = [
    mk({ title: 'Připravit prezentaci', priority: 'high', dueAt: at(1, 10) }, 0),
    mk({ title: 'Zavolat zubaři', priority: 'low', swimlane: INBOX_DEFAULT_LANES[1], dueAt: toDateKey(addDays(now, 2)), allDay: true }, 0),
    mk({ title: 'Napsat dokumentaci', projectId: school.id, swimlane: PROJECT_DEFAULT_LANES[1], priority: 'high', dueAt: at(0, 15) }, 0),
    mk({ title: 'Implementovat routování', projectId: school.id, swimlane: PROJECT_DEFAULT_LANES[2], done: true }, 0),
    mk({ title: 'Natestovat aplikaci', projectId: school.id, swimlane: PROJECT_DEFAULT_LANES[0], dueAt: at(3, 9) }, 0),
    mk({ title: 'Nakoupit potraviny', projectId: home.id, swimlane: PROJECT_DEFAULT_LANES[0], priority: 'low', dueAt: toDateKey(addDays(now, 1)), allDay: true }, 0),
  ];
  const reports: Report[] = [
    { id: uid(), name: 'Přehled stavu', period: 'month', kind: 'status' },
    { id: uid(), name: 'Priority úkolů', period: 'all', kind: 'priority' },
  ];
  return { tasks, projects: [school, home], reports, inboxLanes: [...INBOX_DEFAULT_LANES] };
}
