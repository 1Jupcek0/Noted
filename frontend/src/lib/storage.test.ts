import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION, readJson, removeKey, writeJson } from './storage';

describe('storage', () => {
  it('zapíše a přečte hodnotu', () => {
    expect(writeJson('k', { a: 1 })).toBe(true);
    expect(readJson('k', null)).toEqual({ a: 1 });
  });
  it('vrátí fallback pro chybějící klíč', () => {
    expect(readJson('missing', 42)).toBe(42);
  });
  it('vrátí fallback pro poškozený JSON', () => {
    localStorage.setItem('bad', '{nope');
    expect(readJson('bad', 'x')).toBe('x');
  });
  it('vrátí fallback při jiné verzi schématu', () => {
    localStorage.setItem('old', JSON.stringify({ v: SCHEMA_VERSION + 1, data: 1 }));
    expect(readJson('old', 'x')).toBe('x');
  });
  it('removeKey smaže hodnotu', () => {
    writeJson('r', 1);
    removeKey('r');
    expect(readJson('r', 0)).toBe(0);
  });
  it('zápis při plném úložišti vrátí false místo výjimky', () => {
    const full = { setItem: () => { throw new Error('quota'); } } as unknown as Storage;
    expect(writeJson('k', 1, full)).toBe(false);
  });
});
