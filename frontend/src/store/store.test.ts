import { beforeEach, describe, expect, it } from 'vitest';
import { useAuth } from './useAuth';
import { flushData, useData } from './useData';

const draft = {
  title: 'Test',
  description: '',
  done: false,
  type: 'once' as const,
  priority: 'medium' as const,
  projectId: null,
  swimlane: 'Co nejdříve',
  dueAt: null,
  allDay: false,
};

beforeEach(() => {
  useData.getState().unload();
  useAuth.setState({ users: [], current: null, failed: 0, lockedUntil: 0 });
  useData.setState({ username: 'tester' });
});

describe('useData', () => {
  it('saveTask vytvoří a upraví úkol', () => {
    const t = useData.getState().saveTask({ ...draft, title: '  Nový úkol ' });
    expect(useData.getState().tasks).toHaveLength(1);
    expect(t.title).toBe('Nový úkol');
    useData.getState().saveTask({ ...draft, id: t.id, title: 'Přejmenovaný' });
    expect(useData.getState().tasks).toHaveLength(1);
    expect(useData.getState().tasks[0].title).toBe('Přejmenovaný');
  });

  it('nové úkoly dostávají postupné pořadí ve sloupci', () => {
    useData.getState().saveTask(draft);
    useData.getState().saveTask(draft);
    expect(useData.getState().tasks.map((t) => t.order)).toEqual([0, 1]);
  });

  it('toggleTask přepíná splnění', () => {
    const t = useData.getState().saveTask(draft);
    useData.getState().toggleTask(t.id);
    expect(useData.getState().tasks[0].done).toBe(true);
  });

  it('smazání projektu smaže i jeho úkoly', () => {
    const p = useData.getState().saveProject({ name: 'P' });
    useData.getState().saveTask({ ...draft, projectId: p.id, swimlane: p.swimlanes[0] });
    useData.getState().saveTask(draft);
    useData.getState().deleteProject(p.id);
    expect(useData.getState().projects).toHaveLength(0);
    expect(useData.getState().tasks).toHaveLength(1);
  });

  it('přejmenování sloupce přesune jeho úkoly', () => {
    const t = useData.getState().saveTask(draft);
    useData.getState().renameLane(null, 'Co nejdříve', 'Dnes');
    expect(useData.getState().inboxLanes).toContain('Dnes');
    expect(useData.getState().tasks.find((x) => x.id === t.id)?.swimlane).toBe('Dnes');
  });

  it('nepovolí duplicitní sloupec', () => {
    useData.getState().addLane(null, 'Co nejdříve');
    expect(useData.getState().inboxLanes.filter((l) => l === 'Co nejdříve')).toHaveLength(1);
  });

  it('data se perzistují a načtou zpět', () => {
    useData.getState().saveTask(draft);
    flushData();
    useData.getState().unload();
    useData.getState().load('tester');
    expect(useData.getState().tasks).toHaveLength(1);
  });
});

describe('useAuth', () => {
  const reg = { username: 'jana', email: 'jana@example.com', password: 'Heslo1234' };

  it('registrace uloží hash, ne heslo, a založí ukázková data', async () => {
    const res = await useAuth.getState().register(reg);
    expect(res.errors).toBeUndefined();
    expect(localStorage.getItem('noted.users')).not.toContain('Heslo1234');
    expect(useAuth.getState().current).toBe('jana');
    expect(useData.getState().tasks.length).toBeGreaterThan(0);
  });

  it('odmítne duplicitní uživatele a neplatné vstupy', async () => {
    await useAuth.getState().register(reg);
    const dup = await useAuth.getState().register({ ...reg, username: 'JANA' });
    expect(dup.errors?.username).toBeDefined();
    const bad = await useAuth.getState().register({ username: 'x', email: 'x', password: 'x' });
    expect(Object.keys(bad.errors ?? {})).toEqual(expect.arrayContaining(['username', 'email', 'password']));
  });

  it('přihlášení: správné i špatné heslo', async () => {
    await useAuth.getState().register(reg);
    useAuth.getState().logout();
    expect(await useAuth.getState().login('jana', 'spatne123')).not.toBeNull();
    expect(await useAuth.getState().login('jana', 'Heslo1234')).toBeNull();
    expect(useAuth.getState().current).toBe('jana');
  });

  it('po 5 chybných pokusech uzamkne přihlášení', async () => {
    await useAuth.getState().register(reg);
    useAuth.getState().logout();
    for (let i = 0; i < 5; i++) await useAuth.getState().login('jana', 'spatne123');
    const msg = await useAuth.getState().login('jana', 'Heslo1234');
    expect(msg).toMatch(/Příliš mnoho pokusů/);
  });

  it('změna hesla vyžaduje správné staré heslo', async () => {
    await useAuth.getState().register(reg);
    expect(await useAuth.getState().changePassword('spatne123', 'Nove12345')).toMatch(/není správné/);
    expect(await useAuth.getState().changePassword('Heslo1234', 'Nove12345')).toBeNull();
  });
});
