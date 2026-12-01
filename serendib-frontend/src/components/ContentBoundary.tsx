import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { API_URL } from '../api/config';
import { setPlaces } from '../data/travelPlaces';
import { setGuides } from '../data/guides';
import { setSiteContent } from '../data/siteContent';
import { RequestBackoff } from '../domain/requestBackoff';
let fingerprint = '';

function ContentRetry({ retryAt }: { retryAt: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((retryAt - now) / 1000));
  return <button disabled={seconds > 0} onClick={() => window.dispatchEvent(new Event('ceylon-content-retry'))}>
    {seconds ? `Retry in ${seconds}s` : 'Retry'}
  </button>;
}

export default function ContentBoundary({ children }: { children: (version: number) => ReactNode }) {
  const { pathname } = useLocation();
  const [ready, setReady] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0);
  const [retryAt, setRetryAt] = useState(0);
  useEffect(() => {
    let active = true, busy = false, lastSuccess = 0;
    const backoff = new RequestBackoff();
    const controller = new AbortController();
    async function refresh(force = false) {
      if (busy || !backoff.ready || (!force && Date.now() - lastSuccess < 5000)) return;
      busy = true;
      const request = new AbortController();
      const abort = () => request.abort();
      controller.signal.addEventListener('abort', abort);
      const timeout = window.setTimeout(abort, 15000);
      let retryAfter: string | null = null;
      let message = 'The island guide could not be loaded. Check your connection and retry.';
      try {
        const response = await fetch(`${API_URL}/content`, {
          cache: 'no-store', signal: request.signal,
        });
        retryAfter = response.headers.get('Retry-After');
        if (response.status === 429) message = 'The guide service is receiving too many requests. Please wait before retrying.';
        else if (response.status >= 500) message = 'The guide service is temporarily unavailable. Please retry shortly.';
        if (!response.ok) throw Error(message);
        const { data, success } = await response.json();
        if (!success || !data || !['destinations', 'categories', 'guides', 'experiences', 'journeys', 'settings'].every(key => Array.isArray(data[key]))) {
          throw Error('Incomplete guide response');
        }
        if (!active) return;
        const next = JSON.stringify(data);
        if (next !== fingerprint) {
          setPlaces(data.destinations); setGuides(data.guides); setSiteContent(data);
          fingerprint = next; setVersion(v => v + 1);
        }
        backoff.succeed(); lastSuccess = Date.now();
        setRetryAt(0); setReady(true); setError('');
      } catch {
        if (active) { setError(message); setRetryAt(backoff.fail(retryAfter)); }
      } finally { clearTimeout(timeout); controller.signal.removeEventListener('abort', abort); busy = false; }
    }
    void refresh();
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const explicit = () => { void refresh(true); };
    const timer = window.setInterval(tick, 30000);
    window.addEventListener('focus', tick); window.addEventListener('hashchange', tick);
    window.addEventListener('ceylon-content-updated', explicit); window.addEventListener('ceylon-content-retry', explicit);
    return () => {
      active = false; controller.abort(); clearInterval(timer);
      window.removeEventListener('focus', tick); window.removeEventListener('hashchange', tick);
      window.removeEventListener('ceylon-content-updated', explicit); window.removeEventListener('ceylon-content-retry', explicit);
    };
  }, []);
  if (!ready && pathname !== '/' && !pathname.startsWith('/admin')) return <main className="content-loading" aria-live="polite">
    <h1>Ceylon Trail</h1><p>{error || 'Loading the island guide…'}</p>{error && <ContentRetry retryAt={retryAt} />}
  </main>;
  return <>{(ready || pathname === '/') && error && <div className="content-connection-note" role="status">
    {error}{ready && ' Showing the last loaded guide.'} <ContentRetry retryAt={retryAt} />
  </div>}{children(version)}</>;
}
