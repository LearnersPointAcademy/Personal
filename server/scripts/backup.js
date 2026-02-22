import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'membership_fees.db');
const BACKUP_DIR = process.argv[2] || path.join(__dirname, '..', '..', 'backups');

if (!fs.existsSync(DB_PATH)) {
  console.error('Database file not found:', DB_PATH);
  process.exit(1);
}

if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFileName = `membership_fees_backup_${timestamp}.db`;
const backupPath = path.join(BACKUP_DIR, backupFileName);

fs.copyFileSync(DB_PATH, backupPath);
console.log(`Backup created: ${backupPath}`);
console.log(`Size: ${(fs.statSync(backupPath).size / 1024).toFixed(2)} KB`);
