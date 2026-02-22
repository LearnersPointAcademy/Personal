import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { Users, IndianRupee, CheckCircle, AlertCircle } from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [statsData, paymentsData] = await Promise.all([
          api.get('/members/stats'),
          api.get('/payments/history?limit=10'),
        ]);
        setStats(statsData);
        setRecentPayments(paymentsData.payments);
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading dashboard...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Overview of membership fee management</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
            <Users size={20} />
          </div>
          <div className="stat-label">Total Members</div>
          <div className="stat-value">{stats?.totalMembers || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>
            <CheckCircle size={20} />
          </div>
          <div className="stat-label">Paid Members</div>
          <div className="stat-value">{stats?.paidMembers || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>
            <AlertCircle size={20} />
          </div>
          <div className="stat-label">Pending Members</div>
          <div className="stat-value">{stats?.pendingMembers || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--danger-light)', color: 'var(--danger)' }}>
            <IndianRupee size={20} />
          </div>
          <div className="stat-label">Total Dues</div>
          <div className="stat-value">
            <span style={{ fontSize: '1.25rem' }}>₹</span>
            {(stats?.totalDues || 0).toLocaleString('en-IN')}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>
            <IndianRupee size={20} />
          </div>
          <div className="stat-label">Total Collected</div>
          <div className="stat-value">
            <span style={{ fontSize: '1.25rem' }}>₹</span>
            {(stats?.totalCollected || 0).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Recent Payments</h3>
          <Link to="/payments" className="btn btn-outline btn-sm">View All</Link>
        </div>
        <div className="table-wrapper">
          {recentPayments.length === 0 ? (
            <div className="empty-state">
              <p>No payments recorded yet</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Member No</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Recorded By</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map(p => (
                  <tr key={p.id}>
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
                    <td>{p.recorded_by_name}</td>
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
