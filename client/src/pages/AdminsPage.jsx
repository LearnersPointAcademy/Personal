import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api } from '../utils/api';
import Modal from '../components/Modal';
import { Plus, Edit2, Trash2, Key, ShieldCheck, Shield } from 'lucide-react';

export default function AdminsPage() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [resetAdmin, setResetAdmin] = useState(null);

  async function loadAdmins() {
    try {
      const data = await api.get('/admins');
      setAdmins(data.admins);
    } catch (err) {
      toast.error('Failed to load admins');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  async function handleToggleActive(admin) {
    try {
      await api.put(`/admins/${admin.id}`, { is_active: admin.is_active ? 0 : 1 });
      toast.success(`Admin ${admin.is_active ? 'deactivated' : 'activated'}`);
      loadAdmins();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete(admin) {
    if (!window.confirm(`Delete admin "${admin.full_name}"?`)) return;
    try {
      await api.delete(`/admins/${admin.id}`);
      toast.success('Admin deleted');
      loadAdmins();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Admin Management</h2>
          <p>Manage system administrators</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Add Admin
        </button>
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map(a => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {a.role === 'superadmin' ? <ShieldCheck size={16} color="var(--primary)" /> : <Shield size={16} color="var(--gray-400)" />}
                        {a.full_name}
                      </div>
                    </td>
                    <td>{a.username}</td>
                    <td>
                      <span className={`badge ${a.role === 'superadmin' ? 'badge-success' : 'badge-warning'}`}>
                        {a.role}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${a.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {a.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>{new Date(a.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn btn-outline btn-sm" onClick={() => setResetAdmin(a)} title="Reset Password">
                          <Key size={14} />
                        </button>
                        <button
                          className={`btn btn-sm ${a.is_active ? 'btn-outline' : 'btn-success'}`}
                          onClick={() => handleToggleActive(a)}
                        >
                          {a.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a)} title="Delete">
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

      {showAddModal && (
        <AddAdminModal
          onClose={() => setShowAddModal(false)}
          onSave={() => { setShowAddModal(false); loadAdmins(); }}
        />
      )}

      {resetAdmin && (
        <ResetPasswordModal
          admin={resetAdmin}
          onClose={() => setResetAdmin(null)}
        />
      )}
    </div>
  );
}

function AddAdminModal({ onClose, onSave }) {
  const [form, setForm] = useState({ username: '', password: '', full_name: '', role: 'admin' });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admins', form);
      toast.success('Admin created');
      onSave();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Add New Admin"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Creating...' : 'Create Admin'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Full Name *</label>
          <input className="form-control" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Username *</label>
          <input className="form-control" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Password *</label>
          <input type="password" className="form-control" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Role</label>
          <select className="form-control" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
            <option value="admin">Admin</option>
            <option value="superadmin">Super Admin</option>
          </select>
        </div>
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ admin, onClose }) {
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleReset(e) {
    e.preventDefault();
    if (!newPassword) return;
    setSaving(true);
    try {
      await api.put(`/admins/${admin.id}/reset-password`, { new_password: newPassword });
      toast.success('Password reset successfully');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={`Reset Password - ${admin.full_name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleReset} disabled={saving || !newPassword}>
            {saving ? 'Resetting...' : 'Reset Password'}
          </button>
        </>
      }
    >
      <form onSubmit={handleReset}>
        <div className="form-group">
          <label>New Password *</label>
          <input
            type="password"
            className="form-control"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            required
            autoFocus
          />
        </div>
      </form>
    </Modal>
  );
}
