import { create } from 'zustand';
import type { Theme, User } from '../types';
import { hashPassword } from '../lib/crypto';
import { readJson, removeKey, writeJson } from '../lib/storage';
import {
  hasErrors,
  sanitize,
  validatePassword,
  validateRegistration,
  type RegistrationInput,
} from '../lib/validation';
import { flushData, useData } from './useData';

const USERS_KEY = 'noted.users';
const SESSION_KEY = 'noted.session';
const THEME_KEY = 'noted.theme';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 30_000;

const salt = (username: string) => username.toLowerCase();

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  writeJson(THEME_KEY, theme);
}

interface AuthState {
  users: User[];
  current: string | null;
  failed: number;
  lockedUntil: number;

  init: () => void;
  register: (input: RegistrationInput) => Promise<{ errors?: Partial<Record<keyof RegistrationInput, string>> }>;
  login: (username: string, password: string) => Promise<string | null>;
  logout: () => void;
  updateProfile: (p: { displayName: string; email: string }) => string | null;
  changePassword: (oldPwd: string, newPwd: string) => Promise<string | null>;
  setTheme: (t: Theme) => void;
}

export const selectUser = (s: AuthState): User | undefined =>
  s.current ? s.users.find((u) => u.username.toLowerCase() === s.current!.toLowerCase()) : undefined;

export const useAuth = create<AuthState>()((set, get) => ({
  users: [],
  current: null,
  failed: 0,
  lockedUntil: 0,

  init: () => {
    const users = readJson<User[]>(USERS_KEY, []);
    const current = readJson<string | null>(SESSION_KEY, null, sessionStorage);
    const valid = current && users.some((u) => u.username.toLowerCase() === current.toLowerCase());
    set({ users, current: valid ? current : null });
    if (valid) useData.getState().load(current!);
    const stored = readJson<Theme>(THEME_KEY, 'dark');
    applyTheme(valid ? users.find((u) => u.username.toLowerCase() === current!.toLowerCase())!.theme : stored);
  },

  register: async (input) => {
    const errors = validateRegistration(input);
    const username = sanitize(input.username);
    if (!errors.username && get().users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      errors.username = 'Toto uživatelské jméno je již obsazené.';
    }
    if (hasErrors(errors)) return { errors };
    const user: User = {
      username,
      email: input.email.trim(),
      passwordHash: await hashPassword(input.password, salt(username)),
      displayName: username,
      theme: readJson<Theme>(THEME_KEY, 'dark'),
    };
    const users = [...get().users, user];
    writeJson(USERS_KEY, users);
    writeJson(SESSION_KEY, username, sessionStorage);
    useData.getState().seed(username);
    set({ users, current: username });
    return {};
  },

  login: async (username, password) => {
    const now = Date.now();
    if (get().lockedUntil > now) {
      return `Příliš mnoho pokusů. Zkuste to znovu za ${Math.ceil((get().lockedUntil - now) / 1000)} s.`;
    }
    const user = get().users.find((u) => u.username.toLowerCase() === sanitize(username).toLowerCase());
    const ok = user && user.passwordHash === (await hashPassword(password, salt(user.username)));
    if (!user || !ok) {
      const failed = get().failed + 1;
      set(failed >= MAX_ATTEMPTS ? { failed: 0, lockedUntil: now + LOCK_MS } : { failed });
      return 'Nesprávné uživatelské jméno nebo heslo.';
    }
    writeJson(SESSION_KEY, user.username, sessionStorage);
    useData.getState().load(user.username);
    applyTheme(user.theme);
    set({ current: user.username, failed: 0, lockedUntil: 0 });
    return null;
  },

  logout: () => {
    flushData();
    removeKey(SESSION_KEY, sessionStorage);
    useData.getState().unload();
    set({ current: null });
  },

  updateProfile: ({ displayName, email }) => {
    const name = sanitize(displayName);
    if (!name || name.length > 50) return 'Zobrazované jméno musí mít 1–50 znaků.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return 'Zadejte platný e-mail.';
    const user = selectUser(get());
    if (!user) return 'Nejste přihlášeni.';
    const users = get().users.map((u) => (u === user ? { ...u, displayName: name, email: email.trim() } : u));
    writeJson(USERS_KEY, users);
    set({ users });
    return null;
  },

  changePassword: async (oldPwd, newPwd) => {
    const user = selectUser(get());
    if (!user) return 'Nejste přihlášeni.';
    if (user.passwordHash !== (await hashPassword(oldPwd, salt(user.username)))) return 'Současné heslo není správné.';
    const err = validatePassword(newPwd);
    if (err) return err;
    const passwordHash = await hashPassword(newPwd, salt(user.username));
    const users = get().users.map((u) => (u === user ? { ...u, passwordHash } : u));
    writeJson(USERS_KEY, users);
    set({ users });
    return null;
  },

  setTheme: (theme) => {
    applyTheme(theme);
    const user = selectUser(get());
    if (!user) return;
    const users = get().users.map((u) => (u === user ? { ...u, theme } : u));
    writeJson(USERS_KEY, users);
    set({ users });
  },
}));
