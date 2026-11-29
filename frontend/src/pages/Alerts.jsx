import { useEffect, useState } from 'react';
import { Languages, Megaphone, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { can, formatDate, get, patch, post, put } from '../api';
import { Button, Empty, ErrorMessage, Field, Panel, Pill, SectionHeading, Success } from '../components/UI';

const emptyForm = {
  crisisId: '', headline: '', message: '', severity: 'Advisory', language: 'en',
  affectedArea: '', officialSource: '', safetyInstructions: '', expiresAt: ''
};

export default function Alerts({ user }) {
  const [alerts, setAlerts] = useState([]);
  const [crises, setCrises] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const allowed = can(user, 'EmergencyCoordinator', 'SystemAdministrator');

  const load = async () => {
    const [nextAlerts, nextCrises] = await Promise.all([get('/alerts'), get('/crises')]);
    setAlerts(nextAlerts);
    setCrises(nextCrises);
    setForm(current => ({ ...current, crisisId: current.crisisId || nextCrises[0]?.id || '' }));
  };

  useEffect(() => { load().catch(e => setError(e.message)); }, []);

  const save = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setOk('');
    const payload = {
      ...form,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null
    };
    try {
      if (editingId) {
        await put(`/alerts/${editingId}`, payload);
        setOk('Alert updated.');
      } else {
        await post('/alerts', payload);
        setOk('Public alert published.');
      }
      setEditingId('');
      setForm({ ...emptyForm, crisisId: form.crisisId });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const edit = alert => {
    setEditingId(alert.id);
    setForm({
      crisisId: alert.crisisId, headline: alert.headline, message: alert.message,
      severity: alert.severity, language: alert.language, affectedArea: alert.affectedArea || '',
      officialSource: alert.officialSource || '', safetyInstructions: alert.safetyInstructions || '',
      expiresAt: alert.expiresAt ? new Date(alert.expiresAt).toISOString().slice(0, 16) : ''
    });
  };

  const withdraw = async alert => {
    if (!window.confirm('Withdraw this alert from public view?')) return;
    setBusy(true);
    setError('');
    setOk('');
    try {
      await patch(`/alerts/${alert.id}/status`, { status: 'Withdrawn' });
      setOk('Alert withdrawn.');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const sourceIsWebUrl = value => /^https?:\/\//i.test(value);

  return <>
    <SectionHeading kicker="COMMUNICATION / SAFETY" title="Public alerts & safety notices"
      subtitle="Verified, coordinator-approved information for affected communities"
      action={<span className="soft-label"><Megaphone size={15} /> {alerts.length} published notices</span>} />
    <ErrorMessage error={error} />
    <Success message={ok} />
    <div className="dash-grid">
      <Panel title="Verified public alerts" subtitle="Latest updates across operational areas">
        {alerts.length ? alerts.map(alert => <article className={`alert-record alert-${alert.severity.toLowerCase()}`} key={alert.id}>
          <div className="ops-icon"><Megaphone size={20} /></div>
          <div className="ops-data">
            <div className="alert-record-title"><strong>{alert.headline}</strong><Pill>{alert.severity}</Pill></div>
            <p>{alert.message}</p>
            <small><ShieldCheck size={13} /> Verified by coordinator · {formatDate(alert.createdAt)} · <Languages size={13} /> {alert.language.toUpperCase()}</small>
            {alert.affectedArea && <p><strong>Affected area:</strong> {alert.affectedArea}</p>}
            {alert.safetyInstructions && <p><strong>Safety instructions:</strong> {alert.safetyInstructions}</p>}
            {alert.officialSource && <p><strong>Official source:</strong> {sourceIsWebUrl(alert.officialSource)
              ? <a href={alert.officialSource} target="_blank" rel="noopener noreferrer">{alert.officialSource}</a>
              : alert.officialSource}</p>}
            {alert.expiresAt && <small>Expires {formatDate(alert.expiresAt)}</small>}
          </div>
          {allowed && <div className="button-row">
            <Button disabled={busy} variant="secondary" onClick={() => edit(alert)}><Pencil size={15} /> Edit</Button>
            <Button disabled={busy} variant="secondary" onClick={() => withdraw(alert)}><Trash2 size={15} /> Withdraw</Button>
          </div>}
        </article>) : <Empty text="No published public alerts yet." />}
      </Panel>
      <Panel title={allowed ? (editingId ? 'Edit verified alert' : 'Publish a verified alert') : 'Safety information'}
        subtitle={allowed ? 'Only authorised coordinators may broadcast alerts' : 'Read confirmed updates before taking action'}>
        {allowed ? <form className="form-grid" onSubmit={save}>
          <Field label="Crisis event"><select required value={form.crisisId} onChange={e => set('crisisId', e.target.value)}>
            {crises.map(crisis => <option value={crisis.id} key={crisis.id}>{crisis.name}</option>)}
          </select></Field>
          <Field label="Severity"><select value={form.severity} onChange={e => set('severity', e.target.value)}>
            {['Advisory', 'Warning', 'Critical'].map(value => <option key={value}>{value}</option>)}
          </select></Field>
          <Field label="Language"><select value={form.language} onChange={e => set('language', e.target.value)}>
            <option value="en">English</option><option value="si">Sinhala</option><option value="ta">Tamil</option>
          </select></Field>
          <Field label="Headline"><input required minLength={4} maxLength={160} value={form.headline} onChange={e => set('headline', e.target.value)} /></Field>
          <Field label="Affected area"><input maxLength={160} value={form.affectedArea} onChange={e => set('affectedArea', e.target.value)} /></Field>
          <Field label="Official source"><input maxLength={300} value={form.officialSource} onChange={e => set('officialSource', e.target.value)} placeholder="Agency or https:// source URL" /></Field>
          <Field label="Expires at"><input type="datetime-local" value={form.expiresAt} onChange={e => set('expiresAt', e.target.value)} /></Field>
          <Field label="Message"><textarea required minLength={6} maxLength={1500} rows="3" value={form.message} onChange={e => set('message', e.target.value)} /></Field>
          <Field label="Safety instructions"><textarea maxLength={2000} rows="3" value={form.safetyInstructions} onChange={e => set('safetyInstructions', e.target.value)} /></Field>
          <div className="button-row"><Button type="submit" disabled={busy}>{busy ? 'Saving...' : editingId ? 'Save changes' : 'Publish alert'}</Button>
            {editingId && <Button disabled={busy} variant="secondary" onClick={() => { setEditingId(''); setForm({ ...emptyForm, crisisId: form.crisisId }); }}>Cancel edit</Button>}
          </div>
        </form> : <p>Follow current official guidance and local emergency instructions.</p>}
      </Panel>
    </div>
  </>;
}
