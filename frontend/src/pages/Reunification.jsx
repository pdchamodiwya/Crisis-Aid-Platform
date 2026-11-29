import { useEffect, useState } from 'react';
import { HeartHandshake, Search, ShieldCheck } from 'lucide-react';
import { can, formatDate, get, patch, post } from '../api';
import { Button, Empty, ErrorMessage, Field, Panel, Pill, SectionHeading, Success } from '../components/UI';

const emptyReport = { missingPersonName: '', approximateAge: '', lastKnownArea: '', safeContact: '', consentToContact: false };

export default function Reunification({ user }) {
  const [form, setForm] = useState(emptyReport);
  const [reports, setReports] = useState([]);
  const [privateReport, setPrivateReport] = useState(null);
  const [area, setArea] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const staff = can(user, 'EmergencyCoordinator', 'CaseManager', 'SystemAdministrator');
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const search = async () => {
    setError('');
    try { setReports(await get(`/reunification/search?area=${encodeURIComponent(area)}&name=${encodeURIComponent(name)}`)); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { if (staff) search(); }, [staff]);

  const submit = async event => {
    event.preventDefault(); setBusy(true); setError(''); setOk('');
    try {
      const payload = { ...form, approximateAge: form.approximateAge === '' ? null : Number(form.approximateAge) };
      const created = await post('/reunification', payload);
      setOk(`Report ${created.id.slice(0, 8).toUpperCase()} submitted for authorised staff review.`);
      setForm(emptyReport);
      if (staff) await search();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const review = async (report, status) => {
    setBusy(true); setError(''); setOk('');
    try {
      await patch(`/reunification/${report.id}/review`, { status, notes: 'Reviewed by authorised staff' });
      setOk(`Report status updated to ${status}.`); await search();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const viewPrivate = async report => {
    setError(''); setPrivateReport(null);
    try {
      const detail = await get(`/reunification/${report.id}/private`);
      setPrivateReport(detail);
    } catch (e) { setError(e.message); }
  };

  return <>
    <SectionHeading kicker="FAMILY SUPPORT / PRIVATE CASES" title="Family reunification" subtitle="Reports are private and reviewed by authorised staff before contact" />
    <ErrorMessage error={error} /><Success message={ok} />
    <div className="dash-grid">
      <Panel title="Report a missing person" subtitle="Share only details needed for a safe private follow-up">
        <form className="form-grid" onSubmit={submit}>
          <Field label="Name used by the missing person"><input required maxLength={120} value={form.missingPersonName} onChange={e => set('missingPersonName', e.target.value)} /></Field>
          <Field label="Approximate age (optional)"><input type="number" min="0" max="120" value={form.approximateAge} onChange={e => set('approximateAge', e.target.value)} /></Field>
          <Field label="Approximate last-known area"><input required maxLength={80} value={form.lastKnownArea} onChange={e => set('lastKnownArea', e.target.value)} placeholder="Town or neighbourhood only" /></Field>
          <Field label="Safe contact method"><input maxLength={120} value={form.safeContact} onChange={e => set('safeContact', e.target.value)} placeholder="A safe callback method" /></Field>
          <label className="check-row"><input type="checkbox" required checked={form.consentToContact} onChange={e => set('consentToContact', e.target.checked)} /> I consent to authorised staff contacting me privately about this report.</label>
          <div className="capability-notice"><ShieldCheck size={16} /> Children's details, private contact information, and exact addresses are never shown in public search results.</div>
          <Button type="submit" disabled={busy || !form.consentToContact}><HeartHandshake size={16} /> Submit private report</Button>
        </form>
      </Panel>
      {staff && <Panel title="Restricted possible-match review" subtitle="Only authorised staff can search and contact report parties">
        <div className="form-grid">
          <Field label="Approximate area"><input maxLength={80} value={area} onChange={e => setArea(e.target.value)} /></Field>
          <Field label="Name search"><input maxLength={120} value={name} onChange={e => setName(e.target.value)} /></Field>
          <Button onClick={search}><Search size={16} /> Search reports</Button>
        </div>
        {reports.length ? reports.map(report => <article className="ops-record" key={report.id}>
          <div className="ops-icon"><HeartHandshake size={19} /></div>
          <div className="ops-data"><strong>{report.missingPersonName} · {report.approximateAge ?? 'Age not provided'}</strong>
            <span>Last known area: {report.lastKnownArea}</span><small>{formatDate(report.createdAt)}</small></div>
          <Pill>{report.status}</Pill>
          <div className="button-row">
            {report.status === 'PendingReview' && <Button disabled={busy} variant="secondary" onClick={() => review(report, 'Investigating')}>Begin review</Button>}
            {['PendingReview', 'Investigating'].includes(report.status) && <Button disabled={busy} variant="secondary" onClick={() => review(report, 'ContactApproved')}>Approve private contact</Button>}
            {report.status === 'ContactApproved' && <Button disabled={busy} onClick={() => review(report, 'Reunited')}>Confirm reunification</Button>}
            <Button disabled={busy} variant="secondary" onClick={() => viewPrivate(report)}>View safe contact</Button>
          </div>
          {privateReport?.id === report.id && <div className="private-contact-info">
            <strong>Safe contact method:</strong> {privateReport.safeContact} <br />
            <em>Contact should be made privately.</em>
          </div>}
        </article>) : <Empty text="No possible matches found for these filters." />}
      </Panel>}
    </div>
  </>;
}
