# NIS Membership Fee Manager

A local web application for managing membership fees for NIS (Neighbourhood Improvement Society). Built with Node.js, Express, SQLite, and React.

## Features

- **Admin Authentication** - Login system with role-based access (Admin / Super Admin)
- **Member Management** - Add individual members or bulk upload via CSV/Excel
- **Payment Tracking** - Record full or partial payments against member dues
- **Due Calculation** - Automatic tracking of Due Till 2025 (backdata) + 2026 Invoice = Total Due
- **Search & Filter** - Filter members by name, member number, house number, or payment status
- **WhatsApp Integration** - Send payment receipts and automated reminders via Twilio WhatsApp API
- **Backup & Restore** - Create, download, and restore database backups locally
- **Super Admin Panel** - Manage admins, configure settings, and set up automations

## Member Data Fields

| Field | Description |
|-------|-------------|
| House No | House/Flat number |
| Member No | Unique membership number |
| Page No | Page number in register |
| Name | Member's full name |
| House Name | Name of the house |
| Phone | Phone number (for WhatsApp) |
| Due Till 2025 | Pending balance from previous years |
| 2026 Invoice | Current year annual fee (default: ₹1,000) |
| Total Due | Due Till 2025 + 2026 Invoice - Payments |

## Quick Start

### Prerequisites

- Node.js 18+ installed on your PC

### Installation

```bash
# Install dependencies
npm install
cd client && npm install && cd ..

# Build the frontend
cd client && npm run build && cd ..

# Start the application
npm start
```

The app will be available at **http://localhost:5000**

### Default Login

- **Username:** `superadmin`
- **Password:** `admin123`

> Change the default password after first login!

### Development Mode

```bash
# Run backend and frontend in parallel (with hot reload)
npm run dev
```

## Configuration

Copy `.env.example` to `.env` and configure:

```env
PORT=5000
JWT_SECRET=your-secret-key

# WhatsApp via Twilio (optional)
TWILIO_ACCOUNT_SID=your-sid
TWILIO_AUTH_TOKEN=your-token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

## Bulk Upload Format

Upload CSV or Excel files with these columns:

```
Member No, Name, House No, House Name, Page No, Phone, Due Till 2025, 2026 Invoice
```

## Backup

- Use the Backup & Restore page (Super Admin) to create and manage backups
- Backups are stored in the `backups/` folder
- Copy backup files to an external drive or another PC for data safety
- Command-line backup: `npm run backup`

## Tech Stack

- **Backend:** Node.js, Express, better-sqlite3
- **Frontend:** React 18, React Router, Lucide Icons
- **Database:** SQLite (local file storage)
- **Build Tool:** Vite
- **WhatsApp:** Twilio API (optional)
