import { useMemo, useState, type FormEvent } from 'react';
import type { FieldErrors, Report, ReportKind, ReportPeriod } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { buildReport } from '../lib/selectors';
import { hasErrors, validateReport } from '../lib/validation';
import { useData } from '../store/useData';
import { useToast } from '../store/useToast';

const KIND: Record<ReportKind, string> = {
  status: 'Podle stavu',
  priority: 'Podle priority',
  project: 'Podle projektu',
};
const PERIOD: Record<ReportPeriod, string> = { week: 'Posledních 7 dní', month: 'Posledních 30 dní', all: 'Vše' };

function ReportForm({ report, onClose }: { report?: Report; onClose: () => void }) {
  const saveReport = useData((s) => s.saveReport);
  const push = useToast((s) => s.push);
  const [name, setName] = useState(report?.name ?? '');
  const [period, setPeriod] = useState<ReportPeriod>(report?.period ?? 'month');
  const [kind, setKind] = useState<ReportKind>(report?.kind ?? 'status');
  const [errors, setErrors] = useState<FieldErrors<Report>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = validateReport({ name });
    setErrors(next);
    if (hasErrors(next)) return;
    saveReport({ id: report?.id, name, period, kind });
    push('Report uložen.');
    onClose();
  };

  return (
    <Modal title={report ? 'Upravit report' : 'Nový report'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Název</span>
          <input value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} />
          {errors.name && <em className="error">{errors.name}</em>}
        </label>
        <div className="row">
          <label className="field">
            <span>Období</span>
            <select value={period} onChange={(e) => setPeriod(e.target.value as ReportPeriod)}>
              {Object.entries(PERIOD).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Typ reportu</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as ReportKind)}>
              {Object.entries(KIND).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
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

function ReportCard({ report, onEdit, onDelete }: { report: Report; onEdit: () => void; onDelete: () => void }) {
  const tasks = useData((s) => s.tasks);
  const projects = useData((s) => s.projects);
  const data = useMemo(() => buildReport(report, tasks, projects), [report, tasks, projects]);
  const max = Math.max(1, ...data.rows.map((r) => r.value));

  return (
    <article className="card report-card">
      <div className="card-top">
        <div>
          <h2>{report.name}</h2>
          <small className="muted">
            {KIND[report.kind]} · {PERIOD[report.period]}
          </small>
        </div>
        <div>
          <button className="icon-btn" aria-label={`Upravit report ${report.name}`} onClick={onEdit}>
            <Icon name="pencil" size={16} />
          </button>
          <button className="icon-btn" aria-label={`Smazat report ${report.name}`} onClick={onDelete}>
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>
      {data.total === 0 ? (
        <p className="empty">V tomto období nejsou žádné úkoly.</p>
      ) : (
        <>
          <p className="muted">
            Celkem {data.total} úkolů, splněno {data.doneRate} %
          </p>
          <ul className="bars">
            {data.rows.map((r) => (
              <li key={r.label}>
                <span className="bar-label">{r.label}</span>
                <span className="bar-track">
                  <span className="bar-fill" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} />
                </span>
                <span className="bar-value">{r.value}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

export default function Reports() {
  const reports = useData((s) => s.reports);
  const deleteReport = useData((s) => s.deleteReport);
  const [form, setForm] = useState<{ report?: Report } | null>(null);
  const [toDelete, setToDelete] = useState<Report | null>(null);

  return (
    <>
      <header className="page-head">
        <h1>Reporty</h1>
        <button className="btn primary" onClick={() => setForm({})}>
          + Nový report
        </button>
      </header>
      {reports.length === 0 ? (
        <p className="empty">Zatím nemáte žádné reporty.</p>
      ) : (
        <div className="grid cards">
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} onEdit={() => setForm({ report: r })} onDelete={() => setToDelete(r)} />
          ))}
        </div>
      )}
      {form && <ReportForm report={form.report} onClose={() => setForm(null)} />}
      {toDelete && (
        <ConfirmDialog
          title="Smazat report?"
          message={`Report „${toDelete.name}“ bude odstraněn.`}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteReport(toDelete.id);
            setToDelete(null);
          }}
        />
      )}
    </>
  );
}
