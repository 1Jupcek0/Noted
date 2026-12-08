import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/useAuth';
import type { RegistrationInput } from '../lib/validation';
import { Toasts } from '../components/Toasts';

type Errors = Partial<Record<keyof RegistrationInput, string>>;

export default function Login() {
  const current = useAuth((s) => s.current);
  const login = useAuth((s) => s.login);
  const register = useAuth((s) => s.register);
  const navigate = useNavigate();
  const location = useLocation();
  const target = (location.state as { from?: string } | null)?.from ?? '/inbox';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (current) return <Navigate to={target} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    setErrors({});
    try {
      if (mode === 'login') {
        const err = await login(username, password);
        if (err) setFormError(err);
        else navigate(target, { replace: true });
      } else {
        const res = await register({ username, email, password });
        if (res.errors) setErrors(res.errors);
        else navigate('/inbox', { replace: true });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="brand center">
          <span className="logo">N</span>
          <strong>Noted</strong>
        </div>
        <h1>{mode === 'login' ? 'Přihlášení' : 'Nová registrace'}</h1>

        <label className="field">
          <span>Uživatelské jméno</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            aria-invalid={!!errors.username}
          />
          {errors.username && <em className="error">{errors.username}</em>}
        </label>

        {mode === 'register' && (
          <label className="field">
            <span>E-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              aria-invalid={!!errors.email}
            />
            {errors.email && <em className="error">{errors.email}</em>}
          </label>
        )}

        <label className="field">
          <span>Heslo</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            aria-invalid={!!errors.password}
          />
          {errors.password && <em className="error">{errors.password}</em>}
        </label>

        {formError && (
          <p className="error" role="alert">
            {formError}
          </p>
        )}

        <button className="btn primary block" type="submit" disabled={busy}>
          {mode === 'login' ? 'Přihlásit se' : 'Zaregistrovat'}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setErrors({});
            setFormError(null);
          }}
        >
          {mode === 'login' ? 'Nemáte účet? Zaregistrujte se' : 'Už máte účet? Přihlaste se'}
        </button>
        <p className="muted small-print">Data se ukládají lokálně ve vašem prohlížeči (localStorage).</p>
      </form>
      <Toasts />
    </main>
  );
}
