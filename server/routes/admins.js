import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/database.js';
import { authenticate, requireSuperAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireSuperAdmin);

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const admins = db.prepare(
      'SELECT id, username, full_name, role, is_active, created_at FROM admins ORDER BY created_at'
    ).all();
    res.json({ admins });
  } catch (err) {
    console.error('Get admins error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', (req, res) => {
  try {
    const { username, password, full_name, role } = req.body;
    if (!username || !password || !full_name) {
      return res.status(400).json({ error: 'Username, password, and full name are required' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM admins WHERE username = ?').get(username);
    if (existing) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const adminRole = role === 'superadmin' ? 'superadmin' : 'admin';

    const result = db.prepare(
      'INSERT INTO admins (username, password, full_name, role) VALUES (?, ?, ?, ?)'
    ).run(username, hash, full_name, adminRole);

    res.status(201).json({
      message: 'Admin created successfully',
      admin: { id: result.lastInsertRowid, username, full_name, role: adminRole },
    });
  } catch (err) {
    console.error('Create admin error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, role, is_active } = req.body;

    const db = getDb();
    const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(id);
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    if (admin.id === req.admin.id && is_active === 0) {
      return res.status(400).json({ error: 'Cannot deactivate yourself' });
    }

    db.prepare(`
      UPDATE admins
      SET full_name = COALESCE(?, full_name),
          role = COALESCE(?, role),
          is_active = COALESCE(?, is_active),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(full_name || null, role || null, is_active !== undefined ? is_active : null, id);

    res.json({ message: 'Admin updated successfully' });
  } catch (err) {
    console.error('Update admin error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/reset-password', (req, res) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password) {
      return res.status(400).json({ error: 'New password is required' });
    }

    const db = getDb();
    const hash = bcrypt.hashSync(new_password, 10);
    db.prepare("UPDATE admins SET password = ?, updated_at = datetime('now') WHERE id = ?").run(hash, id);

    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    if (parseInt(id) === req.admin.id) {
      return res.status(400).json({ error: 'Cannot delete yourself' });
    }

    const db = getDb();
    db.prepare('DELETE FROM admins WHERE id = ?').run(id);
    res.json({ message: 'Admin deleted successfully' });
  } catch (err) {
    console.error('Delete admin error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
