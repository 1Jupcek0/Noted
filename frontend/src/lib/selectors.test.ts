import { describe, expect, it } from 'vitest';
import type { Project, Task } from '../types';
import { buildReport, moveTask, normalize, projectProgress, search, tasksInLane } from './selectors';

const task = (p: Partial<Task> & Pick<Task, 'id'>): Task => ({
  title: p.id,
  description: '',
  done: false,
  type: 'once',
  priority: 'medium',
  projectId: null,
  swimlane: 'A',
  order: 0,
  dueAt: null,
  allDay: false,
  createdAt: '2026-05-10T10:00:00.000Z',
  updatedAt: '2026-05-10T10:00:00.000Z',
  ...p,
});

const project: Project = {
  id: 'p1', name: 'Škola', description: 'Semestrální práce', status: 'active', favorite: false,
  color: '#fff', swimlanes: ['A', 'B'], createdAt: '2026-05-01T00:00:00.000Z',
};

describe('tasksInLane', () => {
  it('vrací úkoly sloupce seřazené podle order', () => {
    const t = [task({ id: 'b', order: 1 }), task({ id: 'a', order: 0 }), task({ id: 'x', swimlane: 'B' })];
    expect(tasksInLane(t, null, 'A').map((x) => x.id)).toEqual(['a', 'b']);
  });
  it('odděluje schránku od projektů', () => {
    const t = [task({ id: 'a' }), task({ id: 'b', projectId: 'p1' })];
    expect(tasksInLane(t, 'p1', 'A').map((x) => x.id)).toEqual(['b']);
  });
});

describe('projectProgress', () => {
  it('bez úkolů vrací null', () => {
    expect(projectProgress([], 'p1')).toBeNull();
  });
  it('počítá procento splněných', () => {
    const t = [
      task({ id: '1', projectId: 'p1', done: true }),
      task({ id: '2', projectId: 'p1' }),
      task({ id: '3', projectId: 'p1' }),
      task({ id: '4', projectId: 'p1', done: true }),
      task({ id: '5', projectId: 'other', done: true }),
    ];
    expect(projectProgress(t, 'p1')).toBe(50);
  });
});

describe('moveTask', () => {
  const base = [
    task({ id: 'a', order: 0 }),
    task({ id: 'b', order: 1 }),
    task({ id: 'c', order: 2 }),
    task({ id: 'd', swimlane: 'B', order: 0 }),
  ];

  it('přesune v rámci sloupce a přečísluje', () => {
    const r = moveTask(base, 'a', 'A', 2);
    expect(tasksInLane(r, null, 'A').map((x) => x.id)).toEqual(['b', 'c', 'a']);
    expect(tasksInLane(r, null, 'A').map((x) => x.order)).toEqual([0, 1, 2]);
  });
  it('přesune do jiného sloupce na danou pozici', () => {
    const r = moveTask(base, 'a', 'B', 0);
    expect(tasksInLane(r, null, 'B').map((x) => x.id)).toEqual(['a', 'd']);
    expect(r.find((t) => t.id === 'a')?.swimlane).toBe('B');
  });
  it('příliš velký index = poslední místo', () => {
    const r = moveTask(base, 'a', 'B', 99);
    expect(tasksInLane(r, null, 'B').map((x) => x.id)).toEqual(['d', 'a']);
  });
  it('nemění vstupní pole a neexistující id ignoruje', () => {
    const copy = JSON.stringify(base);
    moveTask(base, 'a', 'B', 0);
    expect(JSON.stringify(base)).toBe(copy);
    expect(moveTask(base, 'nope', 'B', 0)).toBe(base);
  });
});

describe('buildReport', () => {
  const now = new Date('2026-05-12T12:00:00');
  const tasks = [
    task({ id: '1', done: true, priority: 'high', projectId: 'p1' }),
    task({ id: '2', priority: 'low' }),
    task({ id: '3', createdAt: '2025-01-01T00:00:00.000Z' }),
  ];

  it('report podle stavu', () => {
    const r = buildReport({ kind: 'status', period: 'all' }, tasks, [project], now);
    expect(r.total).toBe(3);
    expect(r.rows.find((x) => x.label === 'Splněno')?.value).toBe(1);
    expect(r.doneRate).toBe(33);
  });
  it('období filtruje staré úkoly', () => {
    expect(buildReport({ kind: 'status', period: 'week' }, tasks, [project], now).total).toBe(2);
  });
  it('report podle priority a projektu', () => {
    expect(buildReport({ kind: 'priority', period: 'all' }, tasks, [], now).rows[0]).toMatchObject({ label: 'Vysoká', value: 1 });
    const byProject = buildReport({ kind: 'project', period: 'all' }, tasks, [project], now);
    expect(byProject.rows.find((x) => x.label === 'Škola')?.value).toBe(1);
  });
  it('prázdná data nedělí nulou', () => {
    expect(buildReport({ kind: 'status', period: 'all' }, [], [], now).doneRate).toBe(0);
  });
});

describe('search', () => {
  const tasks = [task({ id: '1', title: 'Připravit prezentaci' }), task({ id: '2', title: 'Nakoupit', projectId: 'p1' })];
  it('ignoruje diakritiku a velikost písmen', () => {
    expect(normalize('ŽLUŤOUČKÝ')).toBe('zlutoucky');
    expect(search('PRIPRAVIT', tasks, [project]).map((h) => h.id)).toEqual(['1']);
  });
  it('najde projekt i úkol', () => {
    expect(search('skola', tasks, [project])).toHaveLength(1);
    expect(search('semestralni', tasks, [project])[0].kind).toBe('project');
  });
  it('prázdný dotaz nevrací nic', () => {
    expect(search('  ', tasks, [project])).toEqual([]);
  });
});
