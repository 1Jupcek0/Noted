import type { FieldErrors, Project, Report, TaskDraft } from '../types';

export const LIMITS = {
  title: 120,
  description: 500,
  name: 80,
  username: { min: 3, max: 30 },
  password: { min: 8, max: 72 },
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[\p{L}\p{N}_.-]+$/u;

/** Odstraní řídicí znaky a okrajové mezery – základní sanitace vstupu. */
export function sanitize(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export function validateTask(
  t: Pick<TaskDraft, 'title' | 'description' | 'dueAt' | 'allDay'>,
): FieldErrors<TaskDraft> {
  const e: FieldErrors<TaskDraft> = {};
  const title = sanitize(t.title);
  if (!title) e.title = 'Název úkolu je povinný.';
  else if (title.length > LIMITS.title) e.title = `Název může mít nejvýše ${LIMITS.title} znaků.`;
  if (t.description.length > LIMITS.description) {
    e.description = `Popis může mít nejvýše ${LIMITS.description} znaků.`;
  }
  if (t.dueAt) {
    const shape = t.allDay ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    if (!shape.test(t.dueAt) || Number.isNaN(new Date(t.dueAt).getTime())) e.dueAt = 'Neplatné datum nebo čas.';
  }
  return e;
}

export function validateProject(p: Pick<Project, 'name' | 'description'>): FieldErrors<Project> {
  const e: FieldErrors<Project> = {};
  const name = sanitize(p.name);
  if (!name) e.name = 'Název projektu je povinný.';
  else if (name.length > LIMITS.name) e.name = `Název může mít nejvýše ${LIMITS.name} znaků.`;
  if (p.description.length > LIMITS.description) {
    e.description = `Popis může mít nejvýše ${LIMITS.description} znaků.`;
  }
  return e;
}

export function validateReport(r: Pick<Report, 'name'>): FieldErrors<Report> {
  const e: FieldErrors<Report> = {};
  const name = sanitize(r.name);
  if (!name) e.name = 'Název reportu je povinný.';
  else if (name.length > LIMITS.name) e.name = `Název může mít nejvýše ${LIMITS.name} znaků.`;
  return e;
}

export function validatePassword(password: string): string | null {
  if (password.length < LIMITS.password.min) return `Heslo musí mít alespoň ${LIMITS.password.min} znaků.`;
  if (password.length > LIMITS.password.max) return `Heslo může mít nejvýše ${LIMITS.password.max} znaků.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Heslo musí obsahovat písmeno i číslici.';
  return null;
}

export interface RegistrationInput {
  username: string;
  email: string;
  password: string;
}

export function validateRegistration(v: RegistrationInput): FieldErrors<RegistrationInput> {
  const e: FieldErrors<RegistrationInput> = {};
  const username = sanitize(v.username);
  if (username.length < LIMITS.username.min || username.length > LIMITS.username.max) {
    e.username = `Uživatelské jméno musí mít ${LIMITS.username.min}–${LIMITS.username.max} znaků.`;
  } else if (!USERNAME_RE.test(username)) {
    e.username = 'Povolena jsou jen písmena, číslice a znaky _ . -';
  }
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Zadejte platný e-mail.';
  const pwd = validatePassword(v.password);
  if (pwd) e.password = pwd;
  return e;
}

export const hasErrors = (e: object): boolean => Object.keys(e).length > 0;
