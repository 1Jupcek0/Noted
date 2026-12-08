import { useMemo, useState, type DragEvent } from 'react';
import type { Task, TaskDraft } from '../types';
import { TaskModal } from '../components/TaskModal';
import {
  MONTHS,
  WEEKDAYS,
  addDays,
  dueDateKey,
  dueTime,
  isSameDay,
  monthMatrix,
  startOfWeek,
  toDateKey,
} from '../lib/dates';
import { readJson, writeJson } from '../lib/storage';
import { useData } from '../store/useData';

const HIDDEN_KEY = 'noted.calendar.hidden';
type View = 'month' | 'week';

function sortDay(a: Task, b: Task): number {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  return (dueTime(a.dueAt ?? '') || '').localeCompare(dueTime(b.dueAt ?? '') || '');
}

export default function Calendar() {
  const tasks = useData((s) => s.tasks);
  const projects = useData((s) => s.projects);
  const toggleTask = useData((s) => s.toggleTask);
  const scheduleTask = useData((s) => s.scheduleTask);

  const [view, setView] = useState<View>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [hidden, setHidden] = useState<string[]>(() => readJson<string[]>(HIDDEN_KEY, []));
  const [editing, setEditing] = useState<{ task?: Task; defaults?: Partial<TaskDraft> } | null>(null);
  const [overDay, setOverDay] = useState<string | null>(null);

  const toggleCalendar = (id: string) => {
    const next = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
    setHidden(next);
    writeJson(HIDDEN_KEY, next);
  };

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.dueAt || hidden.includes(t.projectId ?? 'inbox')) continue;
      const key = dueDateKey(t.dueAt);
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    for (const list of map.values()) list.sort(sortDay);
    return map;
  }, [tasks, hidden]);

  const days = useMemo(
    () =>
      view === 'month'
        ? monthMatrix(cursor.getFullYear(), cursor.getMonth())
        : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i)),
    [view, cursor],
  );

  const shift = (dir: -1 | 1) =>
    setCursor((c) => (view === 'month' ? new Date(c.getFullYear(), c.getMonth() + dir, 1) : addDays(c, dir * 7)));

  const title =
    view === 'month'
      ? `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`
      : `${days[0].getDate()}. ${days[0].getMonth() + 1}. – ${days[6].getDate()}. ${days[6].getMonth() + 1}. ${days[6].getFullYear()}`;

  const drop = (e: DragEvent, day: Date) => {
    e.preventDefault();
    setOverDay(null);
    const id = e.dataTransfer.getData('text/event-id');
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const key = toDateKey(day);
    scheduleTask(task.id, task.allDay || !task.dueAt ? key : `${key}T${dueTime(task.dueAt) || '09:00'}`, task.allDay || !task.dueAt);
  };

  const colorOf = (t: Task) => projects.find((p) => p.id === t.projectId)?.color ?? '#9ba1b3';

  return (
    <div className="calendar-page">
      <header className="page-head">
        <h1>Kalendář</h1>
        <div className="head-actions">
          <div className="pills" role="tablist" aria-label="Zobrazení">
            {(['month', 'week'] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                className={`pill${view === v ? ' active' : ''}`}
                onClick={() => setView(v)}
              >
                {v === 'month' ? 'Měsíc' : 'Týden'}
              </button>
            ))}
          </div>
          <button className="btn ghost" onClick={() => shift(-1)} aria-label="Předchozí">
            ‹
          </button>
          <button className="btn ghost" onClick={() => setCursor(new Date())}>
            Dnes
          </button>
          <button className="btn ghost" onClick={() => shift(1)} aria-label="Další">
            ›
          </button>
        </div>
      </header>

      <div className="cal-layout">
        <aside className="cal-panel card">
          <h2>Moje kalendáře</h2>
          {[{ id: 'inbox', name: 'Schránka', color: '#9ba1b3' }, ...projects].map((c) => (
            <label key={c.id} className="check">
              <input type="checkbox" checked={!hidden.includes(c.id)} onChange={() => toggleCalendar(c.id)} />
              <span className="swatch" style={{ background: c.color }} />
              <span>{c.name}</span>
            </label>
          ))}
        </aside>

        <section className="cal-main card" aria-label={title}>
          <h2 className="cal-title">{title}</h2>
          <div className={`cal-grid ${view}`}>
            {WEEKDAYS.map((w) => (
              <div key={w} className="cal-weekday">
                {w}
              </div>
            ))}
            {days.map((d) => {
              const key = toDateKey(d);
              const items = byDay.get(key) ?? [];
              const limit = view === 'month' ? 3 : 99;
              return (
                <div
                  key={key}
                  className={`cal-cell${isSameDay(d, new Date()) ? ' today' : ''}${
                    view === 'month' && d.getMonth() !== cursor.getMonth() ? ' other' : ''
                  }${overDay === key ? ' over' : ''}`}
                  data-date={key}
                  onClick={() => setEditing({ defaults: { dueAt: key, allDay: true } })}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverDay(key);
                  }}
                  onDragLeave={() => setOverDay((o) => (o === key ? null : o))}
                  onDrop={(e) => drop(e, d)}
                >
                  <span className="cal-daynum">{d.getDate()}</span>
                  {items.slice(0, limit).map((t) => (
                    <div
                      key={t.id}
                      className={`cal-event${t.done ? ' done' : ''}`}
                      style={{ borderLeftColor: colorOf(t) }}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/event-id', t.id)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing({ task: t });
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={t.done}
                        aria-label={`Splnit ${t.title}`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleTask(t.id)}
                      />
                      {!t.allDay && t.dueAt && <small>{dueTime(t.dueAt)}</small>}
                      <span className="ev-title">{t.title}</span>
                    </div>
                  ))}
                  {items.length > limit && <small className="muted">+{items.length - limit} další</small>}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {editing && <TaskModal task={editing.task} defaults={editing.defaults} onClose={() => setEditing(null)} />}
    </div>
  );
}
