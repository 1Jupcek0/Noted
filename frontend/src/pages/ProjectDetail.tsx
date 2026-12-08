import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import type { Task, TaskDraft } from '../types';
import { Board } from '../components/Board';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProgressRing } from '../components/ProgressRing';
import { TaskModal } from '../components/TaskModal';
import { projectProgress } from '../lib/selectors';
import { useData } from '../store/useData';
import { useToast } from '../store/useToast';
import { ProjectForm, STATUS_LABEL } from './Projects';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const project = useData((s) => s.projects.find((p) => p.id === id));
  const tasks = useData((s) => s.tasks);
  const deleteProject = useData((s) => s.deleteProject);
  const push = useToast((s) => s.push);
  const [editing, setEditing] = useState<{ task?: Task; defaults?: Partial<TaskDraft> } | null>(null);
  const [editProject, setEditProject] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const projectId = project?.id ?? null;
  const add = useCallback((lane: string) => setEditing({ defaults: { projectId, swimlane: lane } }), [projectId]);
  const edit = useCallback((task: Task) => setEditing({ task }), []);

  if (!project) return <Navigate to="/projects" replace />;
  const pct = projectProgress(tasks, project.id);

  return (
    <>
      <header className="page-head">
        <div>
          <Link to="/projects" className="back">
            ← Projekty
          </Link>
          <h1>{project.name}</h1>
          <p className="muted">
            <span className={`status ${project.status}`}>{STATUS_LABEL[project.status]}</span> {project.description}
          </p>
        </div>
        <div className="head-actions">
          {pct !== null && <ProgressRing percent={pct} color={project.color} size={56} />}
          <button className="btn ghost" onClick={() => setEditProject(true)}>
            Upravit
          </button>
          <button className="btn danger-ghost" onClick={() => setConfirmDelete(true)}>
            Smazat
          </button>
        </div>
      </header>

      <Board projectId={project.id} lanes={project.swimlanes} tasks={tasks} onAddTask={add} onEditTask={edit} />

      {editing && <TaskModal task={editing.task} defaults={editing.defaults} onClose={() => setEditing(null)} />}
      {editProject && <ProjectForm project={project} onClose={() => setEditProject(false)} />}
      {confirmDelete && (
        <ConfirmDialog
          title="Smazat projekt?"
          message={`Projekt „${project.name}“ a všechny jeho úkoly budou trvale odstraněny.`}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            deleteProject(project.id);
            push('Projekt smazán.');
            navigate('/projects');
          }}
        />
      )}
    </>
  );
}
