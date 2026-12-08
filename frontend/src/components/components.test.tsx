import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../pages/Login';
import Inbox from '../pages/Inbox';
import { RequireAuth } from './Layout';
import { TaskModal } from './TaskModal';
import { useAuth } from '../store/useAuth';
import { useData } from '../store/useData';

beforeEach(() => {
  useData.getState().unload();
  useAuth.setState({ users: [], current: null, failed: 0, lockedUntil: 0 });
});

describe('TaskModal', () => {
  it('nedovolí uložit úkol bez názvu', async () => {
    useData.setState({ username: 'u' });
    render(<TaskModal onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));
    expect(screen.getByText('Název úkolu je povinný.')).toBeInTheDocument();
    expect(useData.getState().tasks).toHaveLength(0);
  });

  it('uloží platný úkol a zavře dialog', async () => {
    useData.setState({ username: 'u' });
    let closed = false;
    render(<TaskModal onClose={() => (closed = true)} />);
    await userEvent.type(screen.getByPlaceholderText('Co je potřeba udělat?'), 'Koupit mléko');
    await userEvent.click(screen.getByRole('radio', { name: 'Vysoká' }));
    await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));
    expect(useData.getState().tasks[0]).toMatchObject({ title: 'Koupit mléko', priority: 'high' });
    expect(closed).toBe(true);
  });

  it('Escape dialog zavře', async () => {
    useData.setState({ username: 'u' });
    let closed = false;
    render(<TaskModal onClose={() => (closed = true)} />);
    await userEvent.keyboard('{Escape}');
    expect(closed).toBe(true);
  });
});

describe('Login + routování', () => {
  const app = (path: string) => (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RequireAuth />}>
          <Route path="/inbox" element={<Inbox />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

  it('nepřihlášený uživatel je přesměrován na přihlášení', () => {
    render(app('/inbox'));
    expect(screen.getByRole('heading', { name: 'Přihlášení' })).toBeInTheDocument();
  });

  it('chybné přihlášení zobrazí chybu', async () => {
    render(app('/login'));
    const [user, pwd] = [screen.getByLabelText('Uživatelské jméno'), screen.getByLabelText('Heslo')];
    await userEvent.type(user, 'nikdo');
    await userEvent.type(pwd, 'nesmysl123');
    await userEvent.click(screen.getByRole('button', { name: 'Přihlásit se' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Nesprávné');
  });

  it('registrace přihlásí uživatele a ukáže Schránku s ukázkovými daty', async () => {
    render(app('/login'));
    await userEvent.click(screen.getByRole('button', { name: /Zaregistrujte se/ }));
    await userEvent.type(screen.getByLabelText('Uživatelské jméno'), 'eva');
    await userEvent.type(screen.getByLabelText('E-mail'), 'eva@example.com');
    await userEvent.type(screen.getByLabelText('Heslo'), 'Heslo1234');
    await userEvent.click(screen.getByRole('button', { name: 'Zaregistrovat' }));
    expect(await screen.findByRole('heading', { name: 'Schránka' })).toBeInTheDocument();
    const lane = screen.getByRole('region', { name: 'Sloupec Co nejdříve' });
    expect(within(lane).getByText('Připravit prezentaci')).toBeInTheDocument();
  });

  it('registrace zobrazí chyby validace', async () => {
    render(app('/login'));
    await userEvent.click(screen.getByRole('button', { name: /Zaregistrujte se/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Zaregistrovat' }));
    expect(await screen.findByText('Zadejte platný e-mail.')).toBeInTheDocument();
  });
});
