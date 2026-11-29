import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Send } from 'lucide-react';
import { get, post, patch, formatDate, shortId } from '../api';
import { SectionHeading, Panel, Field, Button, Empty, ErrorMessage, Success } from '../components/UI';

export default function Notifications({ user }) {
  const isAdmin = user?.role === 'SystemAdministrator';
  const canSend = ['SystemAdministrator', 'EmergencyCoordinator'].includes(user?.role);
  const [items, setItems] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [form, setForm] = useState({ recipientId: '', title: '', message: '', language: 'en' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const load = async () => {
    const inbox = await get('/notifications');
    setItems(inbox);
    if (isAdmin) {
      const users = await get('/users');
      setRecipients(users.map(u => ({ id: u.id, label: `${u.displayName} (${u.email}) · ${u.role}` })));
      if (!form.recipientId && users[0]?.id) setForm(f => ({ ...f, recipientId: users[0].id }));
    } else if (canSend) {
      const reqs = await get('/requests');
      const seen = new Set();
      const citizens = reqs.filter(r => r.citizenId && !seen.has(r.citizenId) && seen.add(r.citizenId))
        .map(r => ({ id: r.citizenId, label: `Citizen ${shortId(r.citizenId)} (from ${r.category} request)` }));
      setRecipients(citizens);
      if (!form.recipientId && citizens[0]?.id) setForm(f => ({ ...f, recipientId: citizens[0].id }));
    }
  };

  useEffect(() => { load().catch(e => setError(e.message)); }, []);

  const mark = async id => {
    try { await patch(`/notifications/${id}/read`, {}); await load(); }
    catch (e) { setError(e.message); }
  };

  const send = async e => {
    e.preventDefault();
    setBusy(true); setError(''); setOk('');
    try {
      await post('/notifications/send', form);
      setOk('Notification queued for in-app inbox and email delivery.');
      setForm(f => ({ ...f, title: '', message: '' }));
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  return <>
    <SectionHeading kicker="MESSAGING CENTER" title="My notifications" subtitle="In-app messages remain available even if email delivery is unavailable"/>
    <ErrorMessage error={error}/><Success message={ok}/>
    <div className={canSend ? 'dash-grid' : ''}>
      <Panel title="Message inbox" subtitle="Relevant updates from the response coordination team">
        {items.length ? items.map(n => (
          <div className={`notification-row ${!n.read ? 'unread' : ''}`} key={n.id}>
            <span className="notification-glyph"><Bell size={18}/></span>
            <div><strong>{n.title}</strong><p>{n.message}</p><small>{formatDate(n.at)} · {String(n.language || 'en').toUpperCase()}</small></div>
            {!n.read && <Button variant="outline" onClick={() => mark(n.id)}><CheckCircle2 size={15}/> Mark read</Button>}
          </div>
        )) : <Empty text="No notifications yet. You will see case updates here."/>}
      </Panel>
      {canSend && <Panel title="Send notification" subtitle="Queue an in-app & email alert to a user (en / si / ta)">
        <form className="form-grid" onSubmit={send}>
          <Field label="Recipient">
            {recipients.length ? (
              <select required value={form.recipientId} onChange={e => setForm({ ...form, recipientId: e.target.value })}>
                {recipients.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            ) : (
              <input required value={form.recipientId} onChange={e => setForm({ ...form, recipientId: e.target.value })} placeholder="Recipient User GUID"/>
            )}
          </Field>
          <Field label="Language">
            <select value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}>
              <option value="en">English (EN)</option>
              <option value="si">Sinhala (SI)</option>
              <option value="ta">Tamil (TA)</option>
            </select>
          </Field>
          <Field label="Title"><input required maxLength={160} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Shelter or aid update"/></Field>
          <Field label="Message"><textarea required rows="3" maxLength={1500} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Enter message in selected language"/></Field>
          <Button type="submit" disabled={busy || !form.recipientId}><Send size={16}/> {busy ? 'Sending...' : 'Send notification'}</Button>
        </form>
      </Panel>}
    </div>
  </>;
}