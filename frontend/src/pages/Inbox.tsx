import { useCallback, useState } from 'react';
import type { Task, TaskDraft } from '../types';
import { Board } from '../components/Board';
import { TaskModal } from '../components/TaskModal';
import { useData } from '../store/useData';

export default function Inbox() {
  const tasks = useData((s) => s.tasks);
  const lanes = useData((s) => s.inboxLanes);
  const [editing, setEditing] = useState<{ task?: Task; defaults?: Partial<TaskDraft> } | null>(null);

  const add = useCallback((lane: string) => setEditing({ defaults: { projectId: null, swimlane: lane } }), []);
  const edit = useCallback((task: Task) => setEditing({ task }), []);

  return (
    <>
      <header className="page-head">
        <h1>Schránka</h1>
        <button className="btn primary" onClick={() => setEditing({ defaults: { projectId: null } })}>
          + Přidat úkol
        </button>
      </header>
      <Board projectId={null} lanes={lanes} tasks={tasks} onAddTask={add} onEditTask={edit} />
      {editing && <TaskModal task={editing.task} defaults={editing.defaults} onClose={() => setEditing(null)} />}
    </>
  );
}
