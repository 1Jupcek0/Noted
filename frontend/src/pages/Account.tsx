import { useState, type FormEvent } from 'react';
import { selectUser, useAuth } from '../store/useAuth';
import { useToast } from '../store/useToast';

export default function Account() {
  const user = useAuth(selectUser);
  const updateProfile = useAuth((s) => s.updateProfile);
  const changePassword = useAuth((s) => s.changePassword);
  const setTheme = useAuth((s) => s.setTheme);
  const push = useToast((s) => s.push);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);

  if (!user) return null;

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    const err = updateProfile({ displayName, email });
    setProfileError(err);
    if (!err) push('Profil uložen.');
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    const err = await changePassword(oldPwd, newPwd);
    setPwdError(err);
    if (!err) {
      setOldPwd('');
      setNewPwd('');
      push('Heslo změněno.');
    }
  };

  return (
    <div className="account-page">
      <header className="page-head">
        <h1>Nastavení účtu</h1>
      </header>

      <section className="card section">
        <h2>Osobní údaje</h2>
        <form className="form" onSubmit={saveProfile} noValidate>
          <div className="profile-head">
            <span className="avatar">{displayName.slice(0, 1).toUpperCase() || '?'}</span>
            <div>
              <strong>{user.username}</strong>
              <small className="muted"> (uživatelské jméno nelze změnit)</small>
            </div>
          </div>
          <label className="field">
            <span>Zobrazované jméno</span>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </label>
          <label className="field">
            <span>E-mail</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {profileError && <em className="error">{profileError}</em>}
          <div className="modal-actions">
            <span className="spacer" />
            <button className="btn primary" type="submit">
              Uložit
            </button>
          </div>
        </form>
      </section>

      <section className="card section">
        <h2>Předvolby aplikace</h2>
        <div className="field">
          <span>Motiv</span>
          <div className="pills" role="radiogroup" aria-label="Motiv">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={user.theme === t}
                className={`pill${user.theme === t ? ' active' : ''}`}
                onClick={() => setTheme(t)}
              >
                {t === 'dark' ? 'Tmavý' : 'Světlý'}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card section">
        <h2>Změna hesla</h2>
        <form className="form" onSubmit={savePassword} noValidate>
          <label className="field">
            <span>Současné heslo</span>
            <input type="password" value={oldPwd} onChange={(e) => setOldPwd(e.target.value)} autoComplete="current-password" />
          </label>
          <label className="field">
            <span>Nové heslo</span>
            <input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} autoComplete="new-password" />
          </label>
          {pwdError && <em className="error">{pwdError}</em>}
          <div className="modal-actions">
            <span className="spacer" />
            <button className="btn primary" type="submit">
              Změnit heslo
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
