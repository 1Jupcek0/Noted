import { create } from 'zustand';
import type { Project, Report, Task, TaskDraft } from '../types';
import { uid } from '../lib/id';
import { moveTask as moveTaskPure } from '../lib/selectors';
import { emptyData, PROJECT_DEFAULT_LANES, seedData, type UserData } from '../lib/seed';
import { readJson, writeJson } from '../lib/storage';
import { sanitize } from '../lib/validation';

const dataKey = (username: string) => `noted.data.${username.toLowerCase()}`;

interface DataState extends UserData {
  username: string | null;
  load: (username: string) => void;
  seed: (username: string) => void;
  unload: () => void;

  saveTask: (draft: TaskDraft) => Task;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  moveTask: (id: string, lane: string, index: number) => void;
  scheduleTask: (id: string, dueAt: string, allDay: boolean) => void;

  addLane: (projectId: string | null, name: string) => void;
  renameLane: (projectId: string | null, oldName: string, newName: string) => void;
  deleteLane: (projectId: string | null, name: string) => void;

  saveProject: (p: Partial<Project> & Pick<Project, 'name'>) => Project;
  deleteProject: (id: string) => void;
  toggleFavorite: (id: string) => void;

  saveReport: (r: Partial<Report> & Pick<Report, 'name' | 'period' | 'kind'>) => void;
  deleteReport: (id: string) => void;
}

const PALETTE = ['#6366f1', '#16a34a', '#f5a524', '#ef5b52', '#0ea5e9', '#a855f7'];

export const useData = create<DataState>()((set, get) => ({
  ...emptyData(),
  username: null,

  load: (username) => set({ ...readJson<UserData>(dataKey(username), emptyData()), username }),
  seed: (username) => {
    const data = seedData();
    writeJson(dataKey(username), data);
    set({ ...data, username });
  },
  unload: () => set({ ...emptyData(), username: null }),

  saveTask: (draft) => {
    const now = new Date().toISOString();
    const { tasks } = get();
    const clean = { ...draft, title: sanitize(draft.title), description: draft.description.trim() };
    const existing = draft.id ? tasks.find((t) => t.id === draft.id) : undefined;
    let saved: Task;
    if (existing) {
      saved = { ...existing, ...clean, id: existing.id, updatedAt: now };
      set({ tasks: tasks.map((t) => (t.id === existing.id ? saved : t)) });
    } else {
      const lane = tasks.filter((t) => t.projectId === clean.projectId && t.swimlane === clean.swimlane);
      saved = { ...clean, id: uid(), order: lane.length, createdAt: now, updatedAt: now };
      set({ tasks: [...tasks, saved] });
    }
    return saved;
  },
  toggleTask: (id) =>
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, updatedAt: new Date().toISOString() } : t)),
    })),
  deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
  moveTask: (id, lane, index) => set((s) => ({ tasks: moveTaskPure(s.tasks, id, lane, index) })),
  scheduleTask: (id, dueAt, allDay) =>
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, dueAt, allDay, updatedAt: new Date().toISOString() } : t)),
    })),

  addLane: (projectId, name) => {
    const n = sanitize(name);
    if (!n) return;
    if (projectId === null) {
      set((s) => (s.inboxLanes.includes(n) ? s : { inboxLanes: [...s.inboxLanes, n] }));
    } else {
      set((s) => ({
        projects: s.projects.map((p) =>
          p.id === projectId && !p.swimlanes.includes(n) ? { ...p, swimlanes: [...p.swimlanes, n] } : p,
        ),
      }));
    }
  },
  renameLane: (projectId, oldName, newName) => {
    const n = sanitize(newName);
    if (!n || n === oldName) return;
    const rename = (lanes: string[]) => (lanes.includes(n) ? lanes : lanes.map((l) => (l === oldName ? n : l)));
    set((s) => {
      const tasks = s.tasks.map((t) =>
        t.projectId === projectId && t.swimlane === oldName ? { ...t, swimlane: n } : t,
      );
      return projectId === null
        ? { tasks, inboxLanes: rename(s.inboxLanes) }
        : { tasks, projects: s.projects.map((p) => (p.id === projectId ? { ...p, swimlanes: rename(p.swimlanes) } : p)) };
    });
  },
  deleteLane: (projectId, name) =>
    set((s) => {
      const tasks = s.tasks.filter((t) => !(t.projectId === projectId && t.swimlane === name));
      return projectId === null
        ? { tasks, inboxLanes: s.inboxLanes.filter((l) => l !== name) }
        : {
            tasks,
            projects: s.projects.map((p) =>
              p.id === projectId ? { ...p, swimlanes: p.swimlanes.filter((l) => l !== name) } : p,
            ),
          };
    }),

  saveProject: (input) => {
    const { projects } = get();
    const existing = input.id ? projects.find((p) => p.id === input.id) : undefined;
    if (existing) {
      const saved: Project = {
        ...existing,
        ...input,
        id: existing.id,
        name: sanitize(input.name),
        description: (input.description ?? existing.description).trim(),
      };
      set({ projects: projects.map((p) => (p.id === existing.id ? saved : p)) });
      return saved;
    }
    const saved: Project = {
      id: uid(),
      name: sanitize(input.name),
      description: (input.description ?? '').trim(),
      status: input.status ?? 'planned',
      favorite: false,
      color: input.color ?? PALETTE[projects.length % PALETTE.length],
      swimlanes: [...PROJECT_DEFAULT_LANES],
      createdAt: new Date().toISOString(),
    };
    set({ projects: [...projects, saved] });
    return saved;
  },
  deleteProject: (id) =>
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      tasks: s.tasks.filter((t) => t.projectId !== id),
    })),
  toggleFavorite: (id) =>
    set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)) })),

  saveReport: (input) =>
    set((s) => {
      const name = sanitize(input.name);
      if (input.id && s.reports.some((r) => r.id === input.id)) {
        return { reports: s.reports.map((r) => (r.id === input.id ? { ...r, ...input, name } : r)) };
      }
      return { reports: [...s.reports, { id: uid(), name, period: input.period, kind: input.kind }] };
    }),
  deleteReport: (id) => set((s) => ({ reports: s.reports.filter((r) => r.id !== id) })),
}));

/** Zápis do úložiště při každé změně dat (jen když je někdo přihlášen). */
let timer: ReturnType<typeof setTimeout> | undefined;
useData.subscribe((state, prev) => {
  if (!state.username) return;
  if (
    state.tasks === prev.tasks &&
    state.projects === prev.projects &&
    state.reports === prev.reports &&
    state.inboxLanes === prev.inboxLanes
  ) {
    return;
  }
  // debounce – při drag & drop se nezapisuje po každém kroku
  clearTimeout(timer);
  const { username, tasks, projects, reports, inboxLanes } = state;
  timer = setTimeout(() => writeJson(dataKey(username), { tasks, projects, reports, inboxLanes }), 150);
});

/** Okamžitý zápis (např. před odhlášením). */
export function flushData(): void {
  const { username, tasks, projects, reports, inboxLanes } = useData.getState();
  clearTimeout(timer);
  if (username) writeJson(dataKey(username), { tasks, projects, reports, inboxLanes });
}
