import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import '../App.css';

const STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];

function StatusBadge({ status }) {
  const label = status.replace('_', ' ');
  return <span className={`badge badge-${status.toLowerCase()}`}>{label}</span>;
}

export default function ProjectDetail() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('tasks');
  const [taskModal, setTaskModal] = useState(false);
  const [memberModal, setMemberModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    status: 'TODO',
    dueDate: '',
    assigneeId: '',
  });
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('MEMBER');

  const isAdmin = project?.role === 'ADMIN';

  const load = useCallback(() => {
    Promise.all([api.getProject(projectId), api.getTasks(projectId)])
      .then(([p, t]) => {
        setProject(p.project);
        setTasks(t.tasks);
      })
      .catch((e) => setError(e.message));
  }, [projectId]);

  useEffect(load, [load]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.createTask(projectId, {
        ...taskForm,
        assigneeId: taskForm.assigneeId || undefined,
        dueDate: taskForm.dueDate || undefined,
      });
      setTaskModal(false);
      setTaskForm({ title: '', description: '', status: 'TODO', dueDate: '', assigneeId: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await api.updateTask(projectId, taskId, { status });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.deleteTask(projectId, taskId);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await api.addMember(projectId, { email: memberEmail, role: memberRole });
      setMemberModal(false);
      setMemberEmail('');
      setMemberRole('MEMBER');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await api.updateMemberRole(projectId, userId, { role });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member?')) return;
    try {
      await api.removeMember(projectId, userId);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !project) return <p className="error-msg">{error}</p>;
  if (!project) return <p className="loading-screen">Loading project...</p>;

  const members = project.members || [];

  return (
    <>
      <header className="page-header">
        <div>
          <Link to="/projects" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            ← Projects
          </Link>
          <h1 style={{ marginTop: '0.25rem' }}>{project.name}</h1>
          {project.description && (
            <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>{project.description}</p>
          )}
        </div>
        <span className={`badge badge-${project.role.toLowerCase()}`}>{project.role}</span>
      </header>

      {error && <p className="error-msg">{error}</p>}

      <nav className="tabs">
        <button type="button" className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>
          Tasks ({tasks.length})
        </button>
        <button type="button" className={tab === 'team' ? 'active' : ''} onClick={() => setTab('team')}>
          Team ({members.length})
        </button>
      </nav>

      {tab === 'tasks' && (
        <>
          <div style={{ marginBottom: '1rem' }}>
            <button type="button" className="btn-primary" onClick={() => setTaskModal(true)}>
              Add task
            </button>
          </div>
          {tasks.length === 0 ? (
            <p className="empty-state card">No tasks in this project yet.</p>
          ) : (
            <table className="task-table card" style={{ display: 'block', overflowX: 'auto' }}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Due</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => {
                  const overdue =
                    t.dueDate && t.status !== 'DONE' && new Date(t.dueDate) < new Date();
                  return (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.title}</strong>
                        {t.description && (
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.description}</p>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={t.status} />
                        {overdue && (
                          <span className="badge badge-overdue" style={{ marginLeft: '0.35rem' }}>
                            Overdue
                          </span>
                        )}
                      </td>
                      <td>{t.assignee?.name || '—'}</td>
                      <td>{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}</td>
                      <td>
                        <div className="task-actions">
                          <select
                            value={t.status}
                            onChange={(e) => handleStatusChange(t.id, e.target.value)}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s.replace('_', ' ')}
                              </option>
                            ))}
                          </select>
                          {isAdmin && (
                            <button type="button" className="btn-danger" onClick={() => handleDeleteTask(t.id)}>
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </>
      )}

      {tab === 'team' && (
        <>
          {isAdmin && (
            <div style={{ marginBottom: '1rem' }}>
              <button type="button" className="btn-primary" onClick={() => setMemberModal(true)}>
                Add member
              </button>
            </div>
          )}
          <ul className="card members-list">
            {members.map((m) => (
              <li key={m.id} className="member-row">
                <span>
                  <strong>{m.user.name}</strong>
                  <br />
                  <small style={{ color: 'var(--text-muted)' }}>{m.user.email}</small>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {isAdmin ? (
                    <>
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.user.id, e.target.value)}
                        style={{ width: 'auto' }}
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="MEMBER">Member</option>
                      </select>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleRemoveMember(m.user.id)}
                      >
                        Remove
                      </button>
                    </>
                  ) : (
                    <span className={`badge badge-${m.role.toLowerCase()}`}>{m.role}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {taskModal && (
        <div className="modal-overlay" onClick={() => setTaskModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateTask}>
            <h2>New task</h2>
            <div className="form-group">
              <label>Title</label>
              <input
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                rows={2}
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Assignee</label>
              <select
                value={taskForm.assigneeId}
                onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Due date</label>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setTaskModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {memberModal && (
        <div className="modal-overlay" onClick={() => setMemberModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAddMember}>
            <h2>Add team member</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              User must already have an account.
            </p>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
                <option value="MEMBER">Member</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setMemberModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Add
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
