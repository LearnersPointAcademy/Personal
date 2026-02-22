import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../utils/api';
import Modal from '../components/Modal';
import {
  Search,
  Plus,
  Upload,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
} from 'lucide-react';

export default function MembersPage() {
  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editMember, setEditMember] = useState(null);

  const loadMembers = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page, limit: 50 });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);

      const data = await api.get(`/members?${params}`);
      setMembers(data.members);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load members');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => loadMembers(1), 300);
    return () => clearTimeout(timer);
  }, [loadMembers]);

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete member "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/members/${id}`);
      toast.success('Member deleted');
      loadMembers(pagination.page);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Members</h2>
          <p>Manage membership records ({pagination.total} total)</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-outline" onClick={() => setShowUploadModal(true)}>
            <Upload size={16} /> Bulk Upload
          </button>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Add Member
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--gray-200)' }}>
          <div className="search-bar">
            <div className="search-input" style={{ flex: 1 }}>
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, member no, house no..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
            <select
              className="form-control"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
          ) : members.length === 0 ? (
            <div className="empty-state">
              <p>No members found</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Member No</th>
                  <th>Name</th>
                  <th>House No</th>
                  <th>House Name</th>
                  <th>Due Till 2025</th>
                  <th>2026 Invoice</th>
                  <th>Total Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map(m => (
                  <tr key={m.id}>
                    <td>
                      <Link to={`/members/${m.id}`} style={{ fontWeight: 600, color: 'var(--primary)' }}>
                        {m.member_no}
                      </Link>
                    </td>
                    <td style={{ fontWeight: 500 }}>{m.name}</td>
                    <td>{m.house_no}</td>
                    <td>{m.house_name}</td>
                    <td>₹{(m.due_till_2025 || 0).toLocaleString('en-IN')}</td>
                    <td>₹{(m.invoice_2026 || 0).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 600 }}>₹{(m.total_due || 0).toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`badge ${m.total_due <= 0 ? 'badge-success' : 'badge-warning'}`}>
                        {m.total_due <= 0 ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn btn-outline btn-sm" onClick={() => setEditMember(m)} title="Edit">
                          <Edit2 size={14} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(m.id, m.name)} title="Delete">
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

        {pagination.totalPages > 1 && (
          <div className="pagination">
            <span className="page-info">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} members)
            </span>
            <div className="page-buttons">
              <button
                className="btn btn-outline btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => loadMembers(pagination.page - 1)}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <button
                className="btn btn-outline btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadMembers(pagination.page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {showAddModal && (
        <MemberFormModal
          onClose={() => setShowAddModal(false)}
          onSave={() => { setShowAddModal(false); loadMembers(1); }}
        />
      )}

      {editMember && (
        <MemberFormModal
          member={editMember}
          onClose={() => setEditMember(null)}
          onSave={() => { setEditMember(null); loadMembers(pagination.page); }}
        />
      )}

      {showUploadModal && (
        <UploadModal
          onClose={() => setShowUploadModal(false)}
          onUploaded={() => { setShowUploadModal(false); loadMembers(1); }}
        />
      )}
    </div>
  );
}

function MemberFormModal({ member, onClose, onSave }) {
  const [form, setForm] = useState({
    house_no: member?.house_no || '',
    member_no: member?.member_no || '',
    page_no: member?.page_no || '',
    name: member?.name || '',
    house_name: member?.house_name || '',
    phone: member?.phone || '',
    due_till_2025: member?.due_till_2025 || 0,
    invoice_2026: member?.invoice_2026 || 1000,
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (member) {
        await api.put(`/members/${member.id}`, form);
        toast.success('Member updated');
      } else {
        await api.post('/members', form);
        toast.success('Member added');
      }
      onSave();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={member ? 'Edit Member' : 'Add New Member'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving...' : (member ? 'Update' : 'Add Member')}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label>Member No *</label>
            <input
              className="form-control"
              value={form.member_no}
              onChange={e => setForm(f => ({ ...f, member_no: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label>Name *</label>
            <input
              className="form-control"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>House No</label>
            <input
              className="form-control"
              value={form.house_no}
              onChange={e => setForm(f => ({ ...f, house_no: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label>House Name</label>
            <input
              className="form-control"
              value={form.house_name}
              onChange={e => setForm(f => ({ ...f, house_name: e.target.value }))}
            />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Page No</label>
            <input
              className="form-control"
              value={form.page_no}
              onChange={e => setForm(f => ({ ...f, page_no: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label>Phone (for WhatsApp)</label>
            <input
              className="form-control"
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="e.g. 9876543210"
            />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Due Till 2025 (₹)</label>
            <input
              type="number"
              className="form-control"
              value={form.due_till_2025}
              onChange={e => setForm(f => ({ ...f, due_till_2025: parseFloat(e.target.value) || 0 }))}
              min="0"
              step="0.01"
            />
          </div>
          <div className="form-group">
            <label>2026 Invoice (₹)</label>
            <input
              type="number"
              className="form-control"
              value={form.invoice_2026}
              onChange={e => setForm(f => ({ ...f, invoice_2026: parseFloat(e.target.value) || 0 }))}
              min="0"
              step="0.01"
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}

function UploadModal({ onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const data = await api.upload('/members/upload', formData);
      setResult(data);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <Modal
      title="Bulk Upload Members"
      onClose={onClose}
      footer={
        result ? (
          <button className="btn btn-primary" onClick={onUploaded}>Done</button>
        ) : (
          <>
            <button className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleUpload} disabled={!file || uploading}>
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </>
        )
      }
    >
      {result ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem' }}>Upload Complete</p>
          <p>{result.inserted} members added</p>
          <p>{result.skipped} skipped (duplicates or invalid)</p>
        </div>
      ) : (
        <>
          <p style={{ marginBottom: '1rem', color: 'var(--gray-500)', fontSize: '0.875rem' }}>
            Upload a CSV or Excel file with member data. Expected columns:
            <strong> Member No, Name, House No, House Name, Page No, Phone, Due Till 2025, 2026 Invoice</strong>
          </p>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={e => setFile(e.target.files[0])}
            className="form-control"
          />
        </>
      )}
    </Modal>
  );
}
