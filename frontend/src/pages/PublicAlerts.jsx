import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Megaphone, ShieldCheck } from 'lucide-react';
import { formatDate, get } from '../api';
import { Empty, ErrorMessage, Pill, SectionHeading } from '../components/UI';

export default function PublicAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    get('/public/alerts')
      .then(setAlerts)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return <main className="public-alert-page">
    <header className="public-alert-header">
      <a className="logo-line public-alert-brand" href="/">
        <span className="brand-mark"><Megaphone size={20} /></span>
        <strong>Crisis<span>Aid</span></strong>
      </a>
      <a className="public-alert-signin" href="/"><ArrowLeft size={16} /> Sign in</a>
    </header>
    <SectionHeading kicker="PUBLIC SAFETY INFORMATION" title="Emergency alerts"
      subtitle="Current approved notices and safety guidance. This page does not display private case information." />
    <ErrorMessage error={error} />
    {loading ? <div className="loading">Loading current alerts...</div> : alerts.length ? <div className="public-alert-list">
      {alerts.map(alert => <article className={`alert-record alert-${alert.severity.toLowerCase()}`} key={alert.id}>
        <div className="ops-icon"><AlertTriangle size={20} /></div>
        <div className="ops-data">
          <div className="alert-record-title"><strong>{alert.headline}</strong><Pill>{alert.severity}</Pill></div>
          <p>{alert.message}</p>
          {alert.affectedArea && <p><strong>Affected area:</strong> {alert.affectedArea}</p>}
          {alert.safetyInstructions && <div className="public-safety-guidance"><ShieldCheck size={17} /><span>{alert.safetyInstructions}</span></div>}
          {alert.officialSource && <p><strong>Official source:</strong> {/^https?:\/\//i.test(alert.officialSource)
            ? <a href={alert.officialSource} target="_blank" rel="noopener noreferrer">{alert.officialSource}</a>
            : alert.officialSource}</p>}
          <small>{alert.language?.toUpperCase()} · Published {formatDate(alert.createdAt)}{alert.expiresAt ? ` · Expires ${formatDate(alert.expiresAt)}` : ''}</small>
        </div>
      </article>)}
    </div> : <Empty text="There are no current public alerts." />}
    <footer className="public-alert-footer">CrisisAid · Public information only · Not an emergency response service</footer>
  </main>;
}
