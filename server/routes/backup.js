import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticate, requireSuperAdmin } from '../middleware/auth.js';
import { DB_PATH } from '../db/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = Router();
router.use(authenticate, requireSuperAdmin);

const BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');

router.post('/create', (req, res) => {
  try {
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `membership_fees_backup_${timestamp}.db`;
    const backupPath = path.join(BACKUP_DIR, backupFileName);

    fs.copyFileSync(DB_PATH, backupPath);

    res.json({
      message: 'Backup created successfully',
      file: backupFileName,
      path: backupPath,
      size: fs.statSync(backupPath).size,
    });
  } catch (err) {
    console.error('Backup creation error:', err);
    res.status(500).json({ error: 'Failed to create backup: ' + err.message });
  }
});

router.get('/list', (req, res) => {
  try {
    if (!fs.existsSync(BACKUP_DIR)) {
      return res.json({ backups: [] });
    }

    const files = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.endsWith('.db'))
      .map(f => ({
        name: f,
        path: path.join(BACKUP_DIR, f),
        size: fs.statSync(path.join(BACKUP_DIR, f)).size,
        created: fs.statSync(path.join(BACKUP_DIR, f)).birthtime,
      }))
      .sort((a, b) => new Date(b.created) - new Date(a.created));

    res.json({ backups: files });
  } catch (err) {
    console.error('List backups error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/restore/:filename', (req, res) => {
  try {
    const backupPath = path.join(BACKUP_DIR, req.params.filename);
    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ error: 'Backup file not found' });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const preRestoreBackup = path.join(BACKUP_DIR, `pre_restore_${timestamp}.db`);
    fs.copyFileSync(DB_PATH, preRestoreBackup);

    fs.copyFileSync(backupPath, DB_PATH);

    res.json({
      message: 'Database restored successfully. Restart the application for changes to take effect.',
      pre_restore_backup: preRestoreBackup,
    });
  } catch (err) {
    console.error('Restore error:', err);
    res.status(500).json({ error: 'Failed to restore backup: ' + err.message });
  }
});

router.get('/download/:filename', (req, res) => {
  try {
    const backupPath = path.join(BACKUP_DIR, req.params.filename);
    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ error: 'Backup file not found' });
    }
    res.download(backupPath);
  } catch (err) {
    console.error('Download backup error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:filename', (req, res) => {
  try {
    const backupPath = path.join(BACKUP_DIR, req.params.filename);
    if (fs.existsSync(backupPath)) {
      fs.unlinkSync(backupPath);
    }
    res.json({ message: 'Backup deleted successfully' });
  } catch (err) {
    console.error('Delete backup error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
