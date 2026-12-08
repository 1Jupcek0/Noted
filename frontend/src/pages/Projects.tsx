import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { FieldErrors, Project, ProjectStatus } from '../types';
import { Modal } from '../components/Modal';
import { ProgressRing } from '../components/ProgressRing';
import { projectProgress } from '../lib/selectors';
import { LIMITS, hasErrors, validateProject } from '../lib/validation';
import { useData } from '../store/useData';
import { useToast } from '../store/useToast';

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  planned: 'Plánováno',
  active: 'Aktivní',
  done: 'Dokončeno',
};

export function ProjectForm({ project, onClose }: { project?: Project; onClose: () => void }) {
  const saveProject = useData((s) => s.saveProject);
  const push = useToast((s) => s.push);
  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'planned');
  const [color, setColor] = useState(project?.color ?? '#6366f1');
  const [errors, setErrors] = useState<FieldErrors<Project>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = validateProject({ name, description });
    setErrors(next);
    if (hasErrors(next)) return;
    saveProject({ id: project?.id, name, description, status, color });
    push(project ? 'Projekt uložen.' : 'Projekt vytvořen.');
    onClose();
  };

  return (
    <Modal title={project ? 'Upravit projekt' : 'Nový projekt'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Název</span>
          <input value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} />
          {errors.name && <em className="error">{errors.name}</em>}
        </label>
        <label className="field">
          <span>Popis</span>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <small className="muted">
            {description.length}/{LIMITS.description}
          </small>
          {errors.description && <em className="error">{errors.description}</em>}
        </label>
        <div className="row">
          <label className="field">
            <span>Stav</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Barva</span>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
        <div className="modal-actions">
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>
            Zrušit
          </button>
          <button type="submit" className="btn primary">
            Uložit
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Projects() {
  const projects = useData((s) => s.projects);
  const tasks = useData((s) => s.tasks);
  const toggleFavorite = useData((s) => s.toggleFavorite);
  const [filter, setFilter] = useState<'all' | ProjectStatus | 'fav'>('all');
  const [creating, setCreating] = useState(false);

  const visible = useMemo(
    () =>
      projects
        .filter((p) => (filter === 'all' ? true : filter === 'fav' ? p.favorite : p.status === filter))
        .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name, 'cs')),
    [projects, filter],
  );

  return (
    <>
      <header className="page-head">
        <h1>Projekty</h1>
        <button className="btn primary" onClick={() => setCreating(true)}>
          + Nový projekt
        </button>
      </header>

      <div className="pills filters" role="tablist" aria-label="Filtr projektů">
        {(
          [
            ['all', 'Všechny'],
            ['fav', '★ Oblíbené'],
            ['active', 'Aktivní'],
            ['planned', 'Plánováno'],
            ['done', 'Dokončeno'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            role="tab"
            aria-selected={filter === v}
            className={`pill${filter === v ? ' active' : ''}`}
            onClick={() => setFilter(v)}
          >
            {l}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="empty">Žádné projekty k zobrazení.</p>
      ) : (
        <div className="grid cards">
          {visible.map((p) => {
            const pct = projectProgress(tasks, p.id);
            const own = tasks.filter((t) => t.projectId === p.id);
            return (
              <article key={p.id} className="card project-card" style={{ borderTopColor: p.color }}>
                <div className="card-top">
                  <Link to={`/projects/${p.id}`} className="card-title">
                    {p.name}
                  </Link>
                  <button
                    className={`icon-btn star${p.favorite ? ' on' : ''}`}
                    aria-label={p.favorite ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}
                    aria-pressed={p.favorite}
                    onClick={() => toggleFavorite(p.id)}
                  >
                    {p.favorite ? '★' : '☆'}
                  </button>
                </div>
                <p className="muted clamp">{p.description || 'Bez popisu'}</p>
                <small className="muted">
                  {own.filter((t) => t.done).length} / {own.length} úkolů splněno
                </small>
                <div className="card-foot">
                  <span className={`status ${p.status}`}>{STATUS_LABEL[p.status]}</span>
                  {pct !== null && <ProgressRing percent={pct} color={p.color} />}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {creating && <ProjectForm onClose={() => setCreating(false)} />}
    </>
  );
}
