import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

async function getTwilioClient() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    return null;
  }

  try {
    const twilio = await import('twilio');
    return twilio.default(accountSid, authToken);
  } catch {
    return null;
  }
}

router.post('/send-receipt/:paymentId', async (req, res) => {
  try {
    const db = getDb();
    const payment = db.prepare(`
      SELECT p.*, m.name, m.member_no, m.phone, m.total_due, m.house_no, m.house_name
      FROM payments p
      LEFT JOIN members m ON p.member_id = m.id
      WHERE p.id = ?
    `).get(req.params.paymentId);

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    if (!payment.phone) {
      return res.status(400).json({ error: 'Member does not have a phone number' });
    }

    const settings = {};
    const rows = db.prepare('SELECT key, value FROM settings').all();
    for (const r of rows) settings[r.key] = r.value;

    if (settings.whatsapp_enabled !== 'true') {
      return res.status(400).json({ error: 'WhatsApp integration is not enabled. Enable it in settings.' });
    }

    const message = `*NIS Membership - Payment Receipt*\n\n` +
      `Member: ${payment.name}\n` +
      `Member No: ${payment.member_no}\n` +
      `House: ${payment.house_name} (${payment.house_no})\n\n` +
      `Amount Paid: ₹${payment.amount}\n` +
      `Payment Date: ${payment.payment_date}\n` +
      `Payment Type: ${payment.payment_type}\n` +
      `Remaining Due: ₹${payment.total_due}\n\n` +
      `Thank you for your payment!`;

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

    if (!accountSid || !authToken) {
      return res.status(400).json({
        error: 'Twilio credentials not configured. Add TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN to .env',
        preview: message,
      });
    }

    try {
      const twilio = (await import('twilio')).default;
      const client = twilio(accountSid, authToken);
      const phone = payment.phone.startsWith('+') ? payment.phone : `+91${payment.phone}`;

      await client.messages.create({
        body: message,
        from: fromNumber,
        to: `whatsapp:${phone}`,
      });

      db.prepare('UPDATE payments SET receipt_sent = 1 WHERE id = ?').run(req.params.paymentId);

      res.json({ message: 'Receipt sent via WhatsApp', preview: message });
    } catch (twilioErr) {
      console.error('Twilio error:', twilioErr);
      res.status(500).json({ error: 'Failed to send WhatsApp message: ' + twilioErr.message, preview: message });
    }
  } catch (err) {
    console.error('Send receipt error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/send-reminder', async (req, res) => {
  try {
    const { member_ids } = req.body;
    const db = getDb();

    const settings = {};
    const rows = db.prepare('SELECT key, value FROM settings').all();
    for (const r of rows) settings[r.key] = r.value;

    if (settings.whatsapp_enabled !== 'true') {
      return res.status(400).json({ error: 'WhatsApp integration is not enabled' });
    }

    let members;
    if (member_ids && member_ids.length > 0) {
      const placeholders = member_ids.map(() => '?').join(',');
      members = db.prepare(`SELECT * FROM members WHERE id IN (${placeholders}) AND total_due > 0 AND phone != ''`).all(...member_ids);
    } else {
      members = db.prepare("SELECT * FROM members WHERE total_due > 0 AND phone != ''").all();
    }

    const template = settings.reminder_message || 'Dear {name}, your membership fee of INR {amount} is pending. - NIS';
    const results = { sent: 0, failed: 0, noPhone: 0 };

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

    if (!accountSid || !authToken) {
      return res.status(400).json({
        error: 'Twilio credentials not configured',
        members_count: members.length,
      });
    }

    const twilio = (await import('twilio')).default;
    const client = twilio(accountSid, authToken);

    for (const member of members) {
      if (!member.phone) {
        results.noPhone++;
        continue;
      }

      const message = template
        .replace('{name}', member.name)
        .replace('{amount}', member.total_due)
        .replace('{member_no}', member.member_no);

      try {
        const phone = member.phone.startsWith('+') ? member.phone : `+91${member.phone}`;
        await client.messages.create({
          body: message,
          from: fromNumber,
          to: `whatsapp:${phone}`,
        });

        db.prepare('INSERT INTO reminder_log (member_id, message, status) VALUES (?, ?, ?)').run(member.id, message, 'sent');
        results.sent++;
      } catch (e) {
        db.prepare('INSERT INTO reminder_log (member_id, message, status) VALUES (?, ?, ?)').run(member.id, message, 'failed');
        results.failed++;
      }
    }

    res.json({ message: 'Reminders processed', results });
  } catch (err) {
    console.error('Send reminder error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/reminder-log', (req, res) => {
  try {
    const db = getDb();
    const logs = db.prepare(`
      SELECT rl.*, m.name, m.member_no
      FROM reminder_log rl
      LEFT JOIN members m ON rl.member_id = m.id
      ORDER BY rl.sent_at DESC
      LIMIT 100
    `).all();

    res.json({ logs });
  } catch (err) {
    console.error('Get reminder log error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
