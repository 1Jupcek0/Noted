export type Priority = 'low' | 'medium' | 'high';
export type TaskType = 'once' | 'repeat-complete' | 'repeat-interval';
export type ProjectStatus = 'planned' | 'active' | 'done';
export type Theme = 'dark' | 'light';
export type ReportPeriod = 'week' | 'month' | 'all';
export type ReportKind = 'status' | 'priority' | 'project';

export interface Task {
  id: string;
  title: string;
  description: string;
  done: boolean;
  type: TaskType;
  priority: Priority;
  projectId: string | null;
  swimlane: string;
  order: number;
  /** ISO datum (YYYY-MM-DD) nebo lokální datum a čas (YYYY-MM-DDTHH:mm) */
  dueAt: string | null;
  allDay: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  favorite: boolean;
  color: string;
  swimlanes: string[];
  createdAt: string;
}

export interface Report {
  id: string;
  name: string;
  period: ReportPeriod;
  kind: ReportKind;
}

export interface User {
  username: string;
  email: string;
  passwordHash: string;
  displayName: string;
  theme: Theme;
}

export type TaskDraft = Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'order'> & { id?: string };

export type FieldErrors<T> = Partial<Record<keyof T, string>>;
