import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  hasErrors,
  sanitize,
  validatePassword,
  validateProject,
  validateRegistration,
  validateReport,
  validateTask,
} from './validation';

describe('sanitize', () => {
  it('odstraní řídicí znaky a okrajové mezery', () => {
    expect(sanitize('  ahoj\u0000 světe\u0007  ')).toBe('ahoj světe');
  });
  it('zachová české znaky a nové řádky', () => {
    expect(sanitize('Příliš žluťoučký\nkůň')).toBe('Příliš žluťoučký\nkůň');
  });
});

describe('validateTask', () => {
  const ok = { title: 'Úkol', description: '', dueAt: null, allDay: false };

  it('platný úkol nemá chyby', () => {
    expect(hasErrors(validateTask(ok))).toBe(false);
  });
  it('prázdný název je chyba', () => {
    expect(validateTask({ ...ok, title: '   ' }).title).toBeDefined();
  });
  it('příliš dlouhý název je chyba', () => {
    expect(validateTask({ ...ok, title: 'x'.repeat(LIMITS.title + 1) }).title).toBeDefined();
  });
  it('příliš dlouhý popis je chyba', () => {
    expect(validateTask({ ...ok, description: 'x'.repeat(LIMITS.description + 1) }).description).toBeDefined();
  });
  it('celodenní termín vyžaduje formát YYYY-MM-DD', () => {
    expect(validateTask({ ...ok, allDay: true, dueAt: '2026-05-01' }).dueAt).toBeUndefined();
    expect(validateTask({ ...ok, allDay: true, dueAt: '2026-05-01T10:00' }).dueAt).toBeDefined();
  });
  it('časovaný termín vyžaduje datum i čas', () => {
    expect(validateTask({ ...ok, dueAt: '2026-05-01T10:30' }).dueAt).toBeUndefined();
    expect(validateTask({ ...ok, dueAt: '2026-05-01' }).dueAt).toBeDefined();
  });
  it('nesmyslné datum je chyba', () => {
    expect(validateTask({ ...ok, allDay: true, dueAt: '2026-13-45' }).dueAt).toBeDefined();
  });
});

describe('validateProject / validateReport', () => {
  it('vyžadují název', () => {
    expect(validateProject({ name: '', description: '' }).name).toBeDefined();
    expect(validateReport({ name: ' ' }).name).toBeDefined();
  });
  it('přijmou platná data', () => {
    expect(hasErrors(validateProject({ name: 'Škola', description: 'x' }))).toBe(false);
    expect(hasErrors(validateReport({ name: 'Týden' }))).toBe(false);
  });
});

describe('validatePassword', () => {
  it.each([
    ['krátké1', false],
    ['jenpísmenka', false],
    ['12345678', false],
    ['Heslo1234', true],
  ])('%s → platné: %s', (pwd, valid) => {
    expect(validatePassword(pwd) === null).toBe(valid);
  });
});

describe('validateRegistration', () => {
  it('přijme platnou registraci', () => {
    expect(hasErrors(validateRegistration({ username: 'jan_novak', email: 'jan@example.com', password: 'Heslo1234' }))).toBe(false);
  });
  it('odmítne špatný e-mail, jméno i heslo', () => {
    const e = validateRegistration({ username: 'a b', email: 'nope', password: '1' });
    expect(e.username).toBeDefined();
    expect(e.email).toBeDefined();
    expect(e.password).toBeDefined();
  });
});
