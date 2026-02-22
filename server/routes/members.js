import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import path from 'path';
import { getDb } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
const upload = multer({ dest: '/tmp/uploads/' });

router.use(authenticate);

router.get('/', (req, res) => {
  try {
    const { search, page = 1, limit = 50, status } = req.query;
    const db = getDb();
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = '1=1';
    const params = [];

    if (search) {
      whereClause += ' AND (member_no LIKE ? OR name LIKE ? OR house_no LIKE ? OR house_name LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    if (status === 'paid') {
      whereClause += ' AND total_due <= 0';
    } else if (status === 'pending') {
      whereClause += ' AND total_due > 0';
    }

    const countRow = db.prepare(`SELECT COUNT(*) as count FROM members WHERE ${whereClause}`).get(...params);

    const members = db.prepare(`
      SELECT * FROM members WHERE ${whereClause}
      ORDER BY member_no ASC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    res.json({
      members,
      pagination: {
        total: countRow.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countRow.count / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('Get members error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/stats', (req, res) => {
  try {
    const db = getDb();
    const totalMembers = db.prepare('SELECT COUNT(*) as count FROM members').get().count;
    const paidMembers = db.prepare('SELECT COUNT(*) as count FROM members WHERE total_due <= 0').get().count;
    const pendingMembers = db.prepare('SELECT COUNT(*) as count FROM members WHERE total_due > 0').get().count;
    const totalDues = db.prepare('SELECT COALESCE(SUM(total_due), 0) as total FROM members WHERE total_due > 0').get().total;
    const totalCollected = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM payments').get().total;

    res.json({
      totalMembers,
      paidMembers,
      pendingMembers,
      totalDues,
      totalCollected,
    });
  } catch (err) {
    console.error('Get stats error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    const payments = db.prepare(`
      SELECT p.*, a.full_name as recorded_by_name
      FROM payments p
      LEFT JOIN admins a ON p.recorded_by = a.id
      WHERE p.member_id = ?
      ORDER BY p.created_at DESC
    `).all(req.params.id);

    res.json({ member, payments });
  } catch (err) {
    console.error('Get member error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', (req, res) => {
  try {
    const { house_no, member_no, page_no, name, house_name, phone, due_till_2025, invoice_2026 } = req.body;

    if (!member_no || !name) {
      return res.status(400).json({ error: 'Member number and name are required' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM members WHERE member_no = ?').get(member_no);
    if (existing) {
      return res.status(400).json({ error: 'Member number already exists' });
    }

    const dueTill2025 = parseFloat(due_till_2025) || 0;
    const inv2026 = parseFloat(invoice_2026) || 1000;
    const totalDue = dueTill2025 + inv2026;

    const result = db.prepare(`
      INSERT INTO members (house_no, member_no, page_no, name, house_name, phone, due_till_2025, invoice_2026, total_due)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(house_no || '', member_no, page_no || '', name, house_name || '', phone || '', dueTill2025, inv2026, totalDue);

    res.status(201).json({
      message: 'Member added successfully',
      member: { id: result.lastInsertRowid },
    });
  } catch (err) {
    console.error('Create member error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { house_no, member_no, page_no, name, house_name, phone, due_till_2025, invoice_2026 } = req.body;

    const db = getDb();
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    if (member_no && member_no !== member.member_no) {
      const existing = db.prepare('SELECT id FROM members WHERE member_no = ? AND id != ?').get(member_no, req.params.id);
      if (existing) {
        return res.status(400).json({ error: 'Member number already exists' });
      }
    }

    const newDueTill2025 = due_till_2025 !== undefined ? parseFloat(due_till_2025) : member.due_till_2025;
    const newInv2026 = invoice_2026 !== undefined ? parseFloat(invoice_2026) : member.invoice_2026;

    const totalPaid = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE member_id = ?').get(req.params.id).total;
    const newTotalDue = newDueTill2025 + newInv2026 - totalPaid;

    db.prepare(`
      UPDATE members SET
        house_no = COALESCE(?, house_no),
        member_no = COALESCE(?, member_no),
        page_no = COALESCE(?, page_no),
        name = COALESCE(?, name),
        house_name = COALESCE(?, house_name),
        phone = COALESCE(?, phone),
        due_till_2025 = ?,
        invoice_2026 = ?,
        total_due = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      house_no || null, member_no || null, page_no || null,
      name || null, house_name || null, phone || null,
      newDueTill2025, newInv2026, newTotalDue, req.params.id
    );

    res.json({ message: 'Member updated successfully' });
  } catch (err) {
    console.error('Update member error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
    res.json({ message: 'Member deleted successfully' });
  } catch (err) {
    console.error('Delete member error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    let records = [];

    if (ext === '.csv') {
      const content = fs.readFileSync(req.file.path, 'utf-8');
      records = parse(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } else if (ext === '.xlsx' || ext === '.xls') {
      const workbook = XLSX.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      records = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    } else {
      return res.status(400).json({ error: 'Unsupported file format. Use CSV or Excel (.xlsx/.xls)' });
    }

    const db = getDb();
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO members (house_no, member_no, page_no, name, house_name, phone, due_till_2025, invoice_2026, total_due)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((rows) => {
      let inserted = 0;
      let skipped = 0;
      for (const row of rows) {
        const memberNo = row['Member No'] || row['member_no'] || row['MemberNo'] || row['member no'] || '';
        const name = row['Name'] || row['name'] || '';

        if (!memberNo || !name) {
          skipped++;
          continue;
        }

        const houseNo = row['House No'] || row['house_no'] || row['HouseNo'] || row['house no'] || '';
        const pageNo = row['Page No'] || row['page_no'] || row['PageNo'] || row['page no'] || '';
        const houseName = row['House Name'] || row['house_name'] || row['HouseName'] || row['house name'] || '';
        const phone = row['Phone'] || row['phone'] || row['Mobile'] || row['mobile'] || '';
        const dueTill2025 = parseFloat(row['Due Till 2025'] || row['due_till_2025'] || row['DueTill2025'] || 0) || 0;
        const inv2026 = parseFloat(row['2026 Invoice'] || row['invoice_2026'] || row['Invoice2026'] || 1000) || 1000;
        const totalDue = dueTill2025 + inv2026;

        try {
          insertStmt.run(houseNo, memberNo, pageNo, name, houseName, phone, dueTill2025, inv2026, totalDue);
          inserted++;
        } catch (e) {
          skipped++;
        }
      }
      return { inserted, skipped };
    });

    const result = insertMany(records);

    fs.unlinkSync(req.file.path);

    res.json({
      message: `Upload complete: ${result.inserted} members added, ${result.skipped} skipped`,
      ...result,
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Failed to process file: ' + err.message });
  }
});

export default router;
