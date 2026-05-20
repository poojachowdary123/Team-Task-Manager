import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import '../App.css';

function StatusBadge({ status }) {
  const label = status.replace('_', ' ');
  return <span className={`badge badge-${status.toLowerCase()}`}>{label}</span>;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString();
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getDashboard()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error-msg">{error}</p>;
  if (!data) return <p className="loading-screen">Loading dashboard...</p>;

  const { stats, recentTasks, overdueTasks } = data;

  return (
    <>
      <header className="page-header">
        <h1>Dashboard</h1>
        <Link to="/projects" className="btn-primary" style={{ textDecoration: 'none' }}>
          View projects
        </Link>
      </header>

      <section className="stats-grid">
        <article className="stat-card">
          <p className="value">{stats.totalTasks}</p>
          <p className="label">Total tasks</p>
        </article>
        <article className="stat-card">
          <p className="value">{stats.todo}</p>
          <p className="label">To do</p>
        </article>
        <article className="stat-card">
          <p className="value">{stats.inProgress}</p>
          <p className="label">In progress</p>
        </article>
        <article className="stat-card done">
          <p className="value">{stats.done}</p>
          <p className="label">Done</p>
        </article>
        <article className="stat-card overdue">
          <p className="value">{stats.overdue}</p>
          <p className="label">Overdue</p>
        </article>
        <article className="stat-card">
          <p className="value">{stats.assignedToMe}</p>
          <p className="label">Assigned to me</p>
        </article>
      </section>

      <section className="grid-2">
        <div className="card">
          <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Overdue tasks</h2>
          {overdueTasks.length === 0 ? (
            <p className="empty-state" style={{ padding: '1rem' }}>
              No overdue tasks
            </p>
          ) : (
            <ul className="task-list">
              {overdueTasks.map((t) => (
                <li key={t.id} className="task-item">
                  <div>
                    <h4>
                      <Link to={`/projects/${t.project.id}`}>{t.title}</Link>
                    </h4>
                    <p className="meta">
                      {t.project.name} · Due {formatDate(t.dueDate)}
                      {t.assignee && ` · ${t.assignee.name}`}
                    </p>
                  </div>
                  <span className="badge badge-overdue">Overdue</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Recent activity</h2>
          {recentTasks.length === 0 ? (
            <p className="empty-state" style={{ padding: '1rem' }}>
              No tasks yet
            </p>
          ) : (
            <ul className="task-list">
              {recentTasks.map((t) => (
                <li key={t.id} className="task-item">
                  <div>
                    <h4>
                      <Link to={`/projects/${t.project.id}`}>{t.title}</Link>
                    </h4>
                    <p className="meta">{t.project.name}</p>
                  </div>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
