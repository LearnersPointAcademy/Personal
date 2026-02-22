import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api } from '../utils/api';
import { HardDrive, Download, RotateCcw, Trash2, Plus } from 'lucide-react';

export default function BackupPage() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  async function loadBackups() {
    try {
      const data = await api.get('/backup/list');
      setBackups(data.backups);
    } catch (err) {
      toast.error('Failed to load backups');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBackups();
  }, []);

  async function handleCreate() {
    setCreating(true);
    try {
      const data = await api.post('/backup/create');
      toast.success(data.message);
      loadBackups();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleRestore(filename) {
    if (!window.confirm(`Restore from backup "${filename}"?\n\nThis will replace the current database. A pre-restore backup will be created automatically.`)) {
      return;
    }
    try {
      const data = await api.post(`/backup/restore/${filename}`);
      toast.success(data.message);
      loadBackups();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete(filename) {
    if (!window.confirm(`Delete backup "${filename}"?`)) return;
    try {
      await api.delete(`/backup/${filename}`);
      toast.success('Backup deleted');
      loadBackups();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Backup & Restore</h2>
          <p>Manage database backups for data safety</p>
        </div>
        <button className="btn btn-primary" onClick={handleCreate} disabled={creating}>
          <Plus size={16} /> {creating ? 'Creating...' : 'Create Backup'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: 40, height: 40, borderRadius: 'var(--radius)',
              background: 'var(--primary-light)', color: 'var(--primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <HardDrive size={20} />
            </div>
            <div>
              <p style={{ fontWeight: 600 }}>Local Backup System</p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
                Backups are stored in the <code>backups/</code> folder. Copy backup files to another
                system or external drive for additional data safety.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Available Backups ({backups.length})</h3>
        </div>
        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
          ) : backups.length === 0 ? (
            <div className="empty-state">
              <HardDrive size={48} />
              <p style={{ marginTop: '0.5rem' }}>No backups yet. Create your first backup to protect your data.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Size</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {backups.map(b => (
                  <tr key={b.name}>
                    <td style={{ fontWeight: 500 }}>{b.name}</td>
                    <td>{formatSize(b.size)}</td>
                    <td>{new Date(b.created).toLocaleString()}</td>
                    <td>
                      <div className="actions-cell">
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => handleRestore(b.name)}
                          title="Restore from this backup"
                        >
                          <RotateCcw size={14} /> Restore
                        </button>
                        <a
                          href={`/api/backup/download/${b.name}`}
                          className="btn btn-outline btn-sm"
                          title="Download backup"
                        >
                          <Download size={14} />
                        </a>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(b.name)}
                          title="Delete backup"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
