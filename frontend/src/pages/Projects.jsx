import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import '../App.css';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    api
      .getProjects()
      .then((d) => setProjects(d.projects))
      .catch((e) => setError(e.message));
  };

  useEffect(load, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createProject({ name, description });
      setShowModal(false);
      setName('');
      setDescription('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <header className="page-header">
        <h1>Projects</h1>
        <button type="button" className="btn-primary" onClick={() => setShowModal(true)}>
          New project
        </button>
      </header>

      {error && <p className="error-msg">{error}</p>}

      {projects.length === 0 ? (
        <p className="empty-state card">No projects yet. Create your first project to get started.</p>
      ) : (
        <section className="project-grid">
          {projects.map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`} className="project-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              <h3>{p.name}</h3>
              <p>{p.description || 'No description'}</p>
              <footer className="footer">
                <span>
                  {p.taskCount} tasks · {p.memberCount} members
                </span>
                <span className={`badge badge-${p.role.toLowerCase()}`}>{p.role}</span>
              </footer>
            </Link>
          ))}
        </section>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreate}
          >
            <h2>Create project</h2>
            <div className="form-group">
              <label htmlFor="pname">Name</label>
              <input id="pname" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="pdesc">Description</label>
              <textarea id="pdesc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
