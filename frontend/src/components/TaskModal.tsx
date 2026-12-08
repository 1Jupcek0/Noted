import { useMemo, useState, type FormEvent } from 'react';
import type { FieldErrors, Priority, Task, TaskDraft, TaskType } from '../types';
import { dueDateKey, dueTime } from '../lib/dates';
import { LIMITS, hasErrors, validateTask } from '../lib/validation';
import { INBOX_DEFAULT_LANES } from '../lib/seed';
import { useData } from '../store/useData';
import { useToast } from '../store/useToast';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

interface Props {
  task?: Task | null;
  defaults?: Partial<TaskDraft>;
  onClose: () => void;
}

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Nízká' },
  { value: 'medium', label: 'Střední' },
  { value: 'high', label: 'Vysoká' },
];

const TYPES: { value: TaskType; label: string }[] = [
  { value: 'once', label: 'Jednorázový' },
  { value: 'repeat-complete', label: 'Opakování po splnění' },
  { value: 'repeat-interval', label: 'Opakování dle intervalu' },
];

export function TaskModal({ task, defaults, onClose }: Props) {
  const projects = useData((s) => s.projects);
  const inboxLanes = useData((s) => s.inboxLanes);
  const saveTask = useData((s) => s.saveTask);
  const deleteTask = useData((s) => s.deleteTask);
  const push = useToast((s) => s.push);

  const [title, setTitle] = useState(task?.title ?? defaults?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [priority, setPriority] = useState<Priority>(task?.priority ?? defaults?.priority ?? 'medium');
  const [type, setType] = useState<TaskType>(task?.type ?? 'once');
  const [projectId, setProjectId] = useState<string | null>(task?.projectId ?? defaults?.projectId ?? null);
  const [swimlane, setSwimlane] = useState(task?.swimlane ?? defaults?.swimlane ?? '');
  const [allDay, setAllDay] = useState(task?.allDay ?? defaults?.allDay ?? true);
  const [date, setDate] = useState(
    task?.dueAt ? dueDateKey(task.dueAt) : defaults?.dueAt ? dueDateKey(defaults.dueAt) : '',
  );
  const [time, setTime] = useState(
    (task?.dueAt && dueTime(task.dueAt)) || (defaults?.dueAt && dueTime(defaults.dueAt)) || '09:00',
  );
  const [errors, setErrors] = useState<FieldErrors<TaskDraft>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const lanes = useMemo(
    () => (projectId ? (projects.find((p) => p.id === projectId)?.swimlanes ?? []) : inboxLanes),
    [projectId, projects, inboxLanes],
  );
  const lane = lanes.includes(swimlane) ? swimlane : (lanes[0] ?? INBOX_DEFAULT_LANES[0]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const dueAt = date ? (allDay ? date : `${date}T${time || '00:00'}`) : null;
    const next = validateTask({ title, description, dueAt, allDay });
    setErrors(next);
    if (hasErrors(next)) return;
    saveTask({
      id: task?.id,
      title,
      description,
      priority,
      type,
      projectId,
      swimlane: lane,
      dueAt,
      allDay: dueAt ? allDay : false,
      done: task?.done ?? false,
    });
    push(task ? 'Úkol uložen.' : 'Úkol vytvořen.');
    onClose();
  };

  return (
    <Modal title={task ? 'Upravit úkol' : 'Nový úkol'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="form">
        <label className="field">
          <span>Název</span>
          <input
            value={title}
            maxLength={LIMITS.title + 20}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Co je potřeba udělat?"
            aria-invalid={!!errors.title}
          />
          {errors.title && <em className="error">{errors.title}</em>}
        </label>

        <label className="field">
          <span>Popis</span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-invalid={!!errors.description}
          />
          <small className="muted">
            {description.length}/{LIMITS.description}
          </small>
          {errors.description && <em className="error">{errors.description}</em>}
        </label>

        <div className="field">
          <span>Priorita</span>
          <div className="pills" role="radiogroup" aria-label="Priorita">
            {PRIORITIES.map((p) => (
              <button
                key={p.value}
                type="button"
                role="radio"
                aria-checked={priority === p.value}
                className={`pill prio-${p.value}${priority === p.value ? ' active' : ''}`}
                onClick={() => setPriority(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <label className="field">
            <span>Typ úkolu</span>
            <select value={type} onChange={(e) => setType(e.target.value as TaskType)}>
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Projekt</span>
            <select value={projectId ?? ''} onChange={(e) => setProjectId(e.target.value || null)}>
              <option value="">Schránka</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Sloupec</span>
            <select value={lane} onChange={(e) => setSwimlane(e.target.value)}>
              {lanes.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="row">
          <label className="field">
            <span>Termín</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errors.dueAt} />
          </label>
          {!allDay && (
            <label className="field">
              <span>Čas</span>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          )}
          <label className="check">
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
            <span>Celý den</span>
          </label>
        </div>
        {errors.dueAt && <em className="error">{errors.dueAt}</em>}

        <div className="modal-actions">
          {task && (
            <button type="button" className="btn danger-ghost" onClick={() => setConfirmDelete(true)}>
              Smazat
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>
            Zrušit
          </button>
          <button type="submit" className="btn primary">
            Uložit
          </button>
        </div>
      </form>
      {confirmDelete && task && (
        <ConfirmDialog
          title="Smazat úkol?"
          message={`Úkol „${task.title}“ bude trvale odstraněn.`}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            deleteTask(task.id);
            push('Úkol smazán.');
            onClose();
          }}
        />
      )}
    </Modal>
  );
}

