import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.post('/', (req, res) => {
  try {
    const { member_id, amount, payment_type, notes } = req.body;

    if (!member_id || !amount) {
      return res.status(400).json({ error: 'Member ID and amount are required' });
    }

    const db = getDb();
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    const paymentAmount = parseFloat(amount);
    if (paymentAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    const type = paymentAmount >= member.total_due ? 'full' : (payment_type || 'partial');

    const result = db.prepare(`
      INSERT INTO payments (member_id, amount, payment_type, notes, recorded_by)
      VALUES (?, ?, ?, ?, ?)
    `).run(member_id, paymentAmount, type, notes || '', req.admin.id);

    const newTotalDue = Math.max(0, member.total_due - paymentAmount);
    db.prepare("UPDATE members SET total_due = ?, updated_at = datetime('now') WHERE id = ?")
      .run(newTotalDue, member_id);

    res.status(201).json({
      message: 'Payment recorded successfully',
      payment: {
        id: result.lastInsertRowid,
        amount: paymentAmount,
        type,
        new_total_due: newTotalDue,
      },
    });
  } catch (err) {
    console.error('Record payment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/history', (req, res) => {
  try {
    const { page = 1, limit = 50, member_id } = req.query;
    const db = getDb();
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = '1=1';
    const params = [];

    if (member_id) {
      whereClause += ' AND p.member_id = ?';
      params.push(member_id);
    }

    const payments = db.prepare(`
      SELECT p.*, m.name as member_name, m.member_no, a.full_name as recorded_by_name
      FROM payments p
      LEFT JOIN members m ON p.member_id = m.id
      LEFT JOIN admins a ON p.recorded_by = a.id
      WHERE ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    const countRow = db.prepare(`
      SELECT COUNT(*) as count FROM payments p WHERE ${whereClause}
    `).get(...params);

    res.json({
      payments,
      pagination: {
        total: countRow.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countRow.count / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('Get payment history error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/receipt/:id', (req, res) => {
  try {
    const db = getDb();
    const payment = db.prepare(`
      SELECT p.*, m.name, m.member_no, m.house_no, m.house_name, m.total_due,
             a.full_name as recorded_by_name
      FROM payments p
      LEFT JOIN members m ON p.member_id = m.id
      LEFT JOIN admins a ON p.recorded_by = a.id
      WHERE p.id = ?
    `).get(req.params.id);

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.json({ receipt: payment });
  } catch (err) {
    console.error('Get receipt error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
