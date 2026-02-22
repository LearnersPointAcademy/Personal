import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../utils/api';
import Modal from '../components/Modal';
import { ArrowLeft, IndianRupee, Send, MessageSquare } from 'lucide-react';

export default function MemberDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  async function loadMember() {
    try {
      const data = await api.get(`/members/${id}`);
      setMember(data.member);
      setPayments(data.payments);
    } catch (err) {
      toast.error('Member not found');
      navigate('/members');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMember();
  }, [id]);

  async function handleSendReceipt(paymentId) {
    try {
      const data = await api.post(`/whatsapp/send-receipt/${paymentId}`);
      toast.success('Receipt sent via WhatsApp');
    } catch (err) {
      if (err.message.includes('not enabled')) {
        toast.error('WhatsApp integration is not enabled. Configure it in Settings.');
      } else if (err.message.includes('not configured')) {
        toast.error('Twilio credentials not configured in .env file.');
      } else {
        toast.error(err.message);
      }
    }
  }

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;
  }

  if (!member) return null;

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const originalDue = member.due_till_2025 + member.invoice_2026;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Link to="/members" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
            <ArrowLeft size={16} /> Back to Members
          </Link>
          <h2>{member.name}</h2>
          <p>Member No: {member.member_no}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowPaymentModal(true)}>
          <IndianRupee size={16} /> Record Payment
        </button>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-label">Due Till 2025</div>
          <div className="stat-value" style={{ fontSize: '1.5rem' }}>₹{member.due_till_2025.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">2026 Invoice</div>
          <div className="stat-value" style={{ fontSize: '1.5rem' }}>₹{member.invoice_2026.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Paid</div>
          <div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--success)' }}>₹{totalPaid.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Remaining Due</div>
          <div className="stat-value" style={{ fontSize: '1.5rem', color: member.total_due > 0 ? 'var(--danger)' : 'var(--success)' }}>
            ₹{member.total_due.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3>Member Details</h3>
          </div>
          <div className="card-body">
            <dl style={{ display: 'grid', gap: '0.75rem' }}>
              {[
                ['House No', member.house_no],
                ['Member No', member.member_no],
                ['Page No', member.page_no],
                ['Name', member.name],
                ['House Name', member.house_name],
                ['Phone', member.phone || 'Not provided'],
                ['Status', member.total_due <= 0 ? 'Paid' : 'Pending'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase' }}>{label}</dt>
                  <dd style={{ fontSize: '0.875rem', fontWeight: 500, marginTop: '0.125rem' }}>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Payment History</h3>
          </div>
          <div className="table-wrapper">
            {payments.length === 0 ? (
              <div className="empty-state">
                <p>No payments recorded yet</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Type</th>
                    <th>Notes</th>
                    <th>Recorded By</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map(p => (
                    <tr key={p.id}>
                      <td>{p.payment_date}</td>
                      <td style={{ fontWeight: 600 }}>₹{p.amount.toLocaleString('en-IN')}</td>
                      <td>
                        <span className={`badge ${p.payment_type === 'full' ? 'badge-success' : 'badge-warning'}`}>
                          {p.payment_type}
                        </span>
                      </td>
                      <td>{p.notes || '-'}</td>
                      <td>{p.recorded_by_name}</td>
                      <td>
                        {p.receipt_sent ? (
                          <span className="badge badge-success">Sent</span>
                        ) : (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => handleSendReceipt(p.id)}
                            title="Send receipt via WhatsApp"
                          >
                            <Send size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {showPaymentModal && (
        <PaymentModal
          member={member}
          onClose={() => setShowPaymentModal(false)}
          onSaved={() => {
            setShowPaymentModal(false);
            loadMember();
          }}
        />
      )}
    </div>
  );
}

function PaymentModal({ member, onClose, onSaved }) {
  const [amount, setAmount] = useState(member.total_due > 0 ? member.total_due : 0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (amount <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }
    setSaving(true);
    try {
      await api.post('/payments', {
        member_id: member.id,
        amount: parseFloat(amount),
        notes,
      });
      toast.success('Payment recorded successfully');
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={`Record Payment - ${member.name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-success" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Recording...' : 'Record Payment'}
          </button>
        </>
      }
    >
      <div style={{ marginBottom: '1.25rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
        <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Current Outstanding Due</p>
        <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--danger)' }}>₹{member.total_due.toLocaleString('en-IN')}</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Payment Amount (₹) *</label>
          <input
            type="number"
            className="form-control"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            min="1"
            step="0.01"
            required
          />
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setAmount(member.total_due)}>
              Full (₹{member.total_due.toLocaleString('en-IN')})
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setAmount(500)}>
              ₹500
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setAmount(1000)}>
              ₹1,000
            </button>
          </div>
        </div>

        <div className="form-group">
          <label>Notes (optional)</label>
          <textarea
            className="form-control"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            placeholder="Add payment notes..."
          />
        </div>
      </form>
    </Modal>
  );
}
