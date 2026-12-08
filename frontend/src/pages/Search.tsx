import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Task } from '../types';
import { TaskModal } from '../components/TaskModal';
import { search } from '../lib/selectors';
import { useData } from '../store/useData';

export default function Search() {
  const tasks = useData((s) => s.tasks);
  const projects = useData((s) => s.projects);
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const [editing, setEditing] = useState<Task | null>(null);

  const hits = useMemo(() => search(deferred, tasks, projects), [deferred, tasks, projects]);

  return (
    <>
      <header className="page-head">
        <h1>Hledání</h1>
      </header>
      <input
        className="search-input"
        type="search"
        autoFocus
        placeholder="Hledat úkoly a projekty…"
        aria-label="Hledat"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!deferred.trim() ? (
        <p className="empty">Začněte psát. Hledání ignoruje diakritiku a velikost písmen.</p>
      ) : hits.length === 0 ? (
        <p className="empty">Nic nenalezeno.</p>
      ) : (
        <ul className="results">
          {hits.map((h) => (
            <li key={`${h.kind}-${h.id}`} className="card result">
              {h.kind === 'project' ? (
                <Link to={`/projects/${h.id}`}>{h.title}</Link>
              ) : (
                <button className="link" onClick={() => setEditing(tasks.find((t) => t.id === h.id) ?? null)}>
                  {h.title}
                </button>
              )}
              <small className="muted">{h.subtitle}</small>
            </li>
          ))}
        </ul>
      )}
      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
