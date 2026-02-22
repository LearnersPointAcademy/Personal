import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  async function loadPayments(page = 1) {
    try {
      setLoading(true);
      const data = await api.get(`/payments/history?page=${page}&limit=50`);
      setPayments(data.payments);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Load payments error:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPayments();
  }, []);

  return (
    <div>
      <div className="page-header">
        <h2>Payment History</h2>
        <p>All recorded payments ({pagination.total} total)</p>
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
          ) : payments.length === 0 ? (
            <div className="empty-state">
              <p>No payments recorded yet</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Member</th>
                  <th>Member No</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Notes</th>
                  <th>Recorded By</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id}>
                    <td>#{p.id}</td>
                    <td>
                      <Link to={`/members/${p.member_id}`} style={{ fontWeight: 500 }}>
                        {p.member_name}
                      </Link>
                    </td>
                    <td>{p.member_no}</td>
                    <td style={{ fontWeight: 600 }}>₹{p.amount.toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`badge ${p.payment_type === 'full' ? 'badge-success' : 'badge-warning'}`}>
                        {p.payment_type}
                      </span>
                    </td>
                    <td>{p.payment_date}</td>
                    <td>{p.notes || '-'}</td>
                    <td>{p.recorded_by_name}</td>
                    <td>
                      <span className={`badge ${p.receipt_sent ? 'badge-success' : 'badge-warning'}`}>
                        {p.receipt_sent ? 'Sent' : 'Not sent'}
                      </span>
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
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="page-buttons">
              <button
                className="btn btn-outline btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => loadPayments(pagination.page - 1)}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <button
                className="btn btn-outline btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadPayments(pagination.page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
