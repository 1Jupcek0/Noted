import { memo, useState, type DragEvent } from 'react';
import type { Task } from '../types';
import { formatDue } from '../lib/dates';
import { tasksInLane } from '../lib/selectors';
import { useData } from '../store/useData';
import { useToast } from '../store/useToast';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';

interface Props {
  projectId: string | null;
  lanes: string[];
  tasks: Task[];
  onAddTask: (lane: string) => void;
  onEditTask: (task: Task) => void;
}

const PRIO_LABEL = { low: 'Nízká', medium: 'Střední', high: 'Vysoká' } as const;

const TaskCard = memo(function TaskCard({
  task,
  onEdit,
  onToggle,
}: {
  task: Task;
  onEdit: (t: Task) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <article
      className={`task-card${task.done ? ' completed' : ''}`}
      draggable
      data-testid="task-card"
      onDragStart={(e) => {
        e.dataTransfer.setData('text/task-id', task.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      onClick={() => onEdit(task)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onEdit(task)}
    >
      <label className="round-check" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={task.done}
          onChange={() => onToggle(task.id)}
          aria-label={`Splnit úkol ${task.title}`}
        />
        <span />
      </label>
      <div className="task-body">
        <div className="task-title">{task.title}</div>
        <div className="task-meta">
          <span className={`dot prio-${task.priority}`} title={`Priorita: ${PRIO_LABEL[task.priority]}`} />
          <span>{PRIO_LABEL[task.priority]}</span>
          {task.dueAt && <span className="due">· {formatDue(task.dueAt, task.allDay)}</span>}
        </div>
      </div>
    </article>
  );
});

export function Board({ projectId, lanes, tasks, onAddTask, onEditTask }: Props) {
  const moveTask = useData((s) => s.moveTask);
  const toggleTask = useData((s) => s.toggleTask);
  const addLane = useData((s) => s.addLane);
  const renameLane = useData((s) => s.renameLane);
  const deleteLane = useData((s) => s.deleteLane);
  const push = useToast((s) => s.push);
  const [overLane, setOverLane] = useState<string | null>(null);
  const [laneToDelete, setLaneToDelete] = useState<string | null>(null);

  const drop = (e: DragEvent, lane: string) => {
    e.preventDefault();
    setOverLane(null);
    const id = e.dataTransfer.getData('text/task-id');
    if (!id) return;
    // pozice dle kurzoru: počet karet, jejichž střed je nad ukazatelem
    const cards = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-testid="task-card"]'));
    const index = cards.filter((c) => {
      const r = c.getBoundingClientRect();
      return e.clientY > r.top + r.height / 2;
    }).length;
    moveTask(id, lane, index);
  };

  return (
    <div className="board">
      {lanes.map((lane) => {
        const items = tasksInLane(tasks, projectId, lane);
        return (
          <section
            key={lane}
            className={`lane${overLane === lane ? ' over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setOverLane(lane);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverLane(null);
            }}
            onDrop={(e) => drop(e, lane)}
            aria-label={`Sloupec ${lane}`}
          >
            <header className="lane-head">
              <input
                className="lane-title"
                defaultValue={lane}
                aria-label="Název sloupce"
                maxLength={40}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (!v) e.target.value = lane;
                  else if (v !== lane) {
                    if (lanes.includes(v)) {
                      e.target.value = lane;
                      push('Sloupec s tímto názvem už existuje.', 'error');
                    } else renameLane(projectId, lane, v);
                  }
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
              <span className="count">{items.length}</span>
              <button className="icon-btn" aria-label={`Smazat sloupec ${lane}`} onClick={() => setLaneToDelete(lane)}>
                <Icon name="trash" size={16} />
              </button>
            </header>
            <div className="lane-list">
              {items.map((t) => (
                <TaskCard key={t.id} task={t} onEdit={onEditTask} onToggle={toggleTask} />
              ))}
            </div>
            <button className="add-inline" onClick={() => onAddTask(lane)}>
              + Přidat úkol
            </button>
          </section>
        );
      })}
      <form
        className="lane add-lane"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem('lane') as HTMLInputElement;
          if (!input.value.trim()) return;
          if (lanes.includes(input.value.trim())) push('Sloupec s tímto názvem už existuje.', 'error');
          else addLane(projectId, input.value);
          input.value = '';
        }}
      >
        <input name="lane" placeholder="Nový sloupec…" maxLength={40} aria-label="Název nového sloupce" />
        <button className="btn ghost" type="submit">
          + Přidat sloupec
        </button>
      </form>
      {laneToDelete && (
        <ConfirmDialog
          title="Smazat sloupec?"
          message={`Sloupec „${laneToDelete}“ i všechny jeho úkoly budou odstraněny.`}
          onCancel={() => setLaneToDelete(null)}
          onConfirm={() => {
            deleteLane(projectId, laneToDelete);
            setLaneToDelete(null);
          }}
        />
      )}
    </div>
  );
}
