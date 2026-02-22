import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api } from '../utils/api';
import { Save, MessageSquare, Bell, IndianRupee } from 'lucide-react';

export default function SettingsPage() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await api.get('/settings');
        setSettings(data.settings);
      } catch (err) {
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await api.put('/settings', { settings });
      toast.success('Settings saved successfully');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  function updateSetting(key, value) {
    setSettings(s => ({ ...s, [key]: value }));
  }

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading settings...</div>;
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Settings</h2>
          <p>Configure application settings and automations</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <IndianRupee size={18} /> Fee Configuration
            </h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label>Annual Fee (₹)</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.annual_fee || '1000'}
                  onChange={e => updateSetting('annual_fee', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Current Year</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.current_year || '2026'}
                  onChange={e => updateSetting('current_year', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MessageSquare size={18} /> WhatsApp Integration
            </h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ marginBottom: 0 }}>Enable WhatsApp Integration</label>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={settings.whatsapp_enabled === 'true'}
                    onChange={e => updateSetting('whatsapp_enabled', e.target.checked ? 'true' : 'false')}
                  />
                  <span className="slider"></span>
                </label>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', marginTop: '0.375rem' }}>
                Requires Twilio configuration in the .env file (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM)
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bell size={18} /> Automated Reminders
            </h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ marginBottom: 0 }}>Enable Automated Reminders</label>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={settings.reminder_enabled === 'true'}
                    onChange={e => updateSetting('reminder_enabled', e.target.checked ? 'true' : 'false')}
                  />
                  <span className="slider"></span>
                </label>
              </div>
            </div>
            <div className="form-group">
              <label>Reminder Interval (days)</label>
              <input
                type="number"
                className="form-control"
                value={settings.reminder_interval_days || '30'}
                onChange={e => updateSetting('reminder_interval_days', e.target.value)}
                min="1"
              />
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', marginTop: '0.375rem' }}>
                Reminders will be sent to all members with pending dues at this interval
              </p>
            </div>
            <div className="form-group">
              <label>Reminder Message Template</label>
              <textarea
                className="form-control"
                rows={3}
                value={settings.reminder_message || ''}
                onChange={e => updateSetting('reminder_message', e.target.value)}
                placeholder="Use {name}, {amount}, {member_no} as placeholders"
              />
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', marginTop: '0.375rem' }}>
                Available placeholders: {'{name}'}, {'{amount}'}, {'{member_no}'}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Send Manual Reminders</h3>
          </div>
          <div className="card-body">
            <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: '1rem' }}>
              Send a one-time reminder to all members with pending dues via WhatsApp.
            </p>
            <SendRemindersButton />
          </div>
        </div>
      </div>
    </div>
  );
}

function SendRemindersButton() {
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (!window.confirm('Send reminders to all members with pending dues?')) return;
    setSending(true);
    try {
      const data = await api.post('/whatsapp/send-reminder', {});
      toast.success(`Reminders sent: ${data.results.sent} sent, ${data.results.failed} failed`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <button className="btn btn-primary" onClick={handleSend} disabled={sending}>
      {sending ? 'Sending Reminders...' : 'Send Reminders Now'}
    </button>
  );
}
