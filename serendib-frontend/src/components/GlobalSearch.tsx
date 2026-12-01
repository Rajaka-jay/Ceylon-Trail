import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { places } from '../data/travelPlaces';
import { guides } from '../data/guides';
import { experienceItems } from '../data/siteContent';
import { destinationPhoto } from '../home/sceneData';

const HISTORY_KEY = 'ceylon-recent-searches';

function readHistory(): string[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((value): value is string => typeof value === 'string').slice(0, 5) : [];
  } catch { return []; }
}

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [history, setHistory] = useState(readHistory);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const show = (event?: Event) => {
      if (dialog.current?.open) return;
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (event instanceof CustomEvent && typeof event.detail === 'string') {
        setQuery(event.detail);
        setActive(0);
      }
      setOpen(true);
    };
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.current?.open) setOpen(false);
        else show();
      }
    };
    window.addEventListener('keydown', shortcut);
    window.addEventListener('ceylon-open-search', show);
    return () => {
      window.removeEventListener('keydown', shortcut);
      window.removeEventListener('ceylon-open-search', show);
    };
  }, []);

  useEffect(() => {
    if (!open || !dialog.current) return;
    const element = dialog.current;
    const original = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    input.current?.focus();
    return () => {
      element.close();
      document.body.style.overflow = original;
      returnFocus.current?.focus({ preventScroll: true });
    };
  }, [open]);

  const term = query.trim().toLowerCase().replace(/^trinco$/, 'trincomalee');
  const results = [
    ...places.map(place => ({
      id: 'd' + place.id, title: place.name, kind: 'Destination', location: place.location,
      description: [place.region, place.shortDescription, place.category?.name, ...place.tags].join(' '),
      to: '/destinations/' + place.id, image: destinationPhoto(place.slug, place.imageUrl),
    })),
    ...guides.map(guide => ({
      id: 'g' + guide.id, title: guide.title, kind: 'Field note', location: '',
      description: guide.excerpt, to: '/guides/' + guide.slug, image: undefined,
    })),
    ...experienceItems.map(item => ({
      id: 'e' + item.id, title: item.title, kind: 'Experience', location: item.location,
      description: item.description, to: '/experiences', image: undefined,
    })),
  ].filter(item => term ? (item.title + ' ' + item.location + ' ' + item.description).toLowerCase().includes(term) : item.kind === 'Destination')
    .slice(0, term ? 20 : 4);

  function selectQuery(value: string) { setQuery(value); setActive(0); }
  function remember() {
    const value = query.trim();
    if (value) {
      const recent = [value, ...history.filter(item => item !== value)].slice(0, 5);
      setHistory(recent);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(recent)); } catch { /* Optional history. */ }
    }
    setOpen(false);
  }

  return <>
    <button className="global-search-trigger" aria-label="Search all Ceylon Trail content" title="Search Ceylon Trail (Ctrl K)" type="button"
      onClick={() => window.dispatchEvent(new Event('ceylon-open-search'))}><Search size={18} /><span>Search</span></button>
    <dialog ref={dialog} className="trail-search-dialog" aria-label="Search Ceylon Trail"
      onCancel={event => { event.preventDefault(); setOpen(false); }}
      onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      {open && <div className="trail-search-content">
        <form className="trail-search-input" onSubmit={event => {
          event.preventDefault();
          list.current?.querySelectorAll('a')[Math.min(active, results.length - 1)]?.click();
        }}>
          <Search size={21} />
          <label className="sr-only" htmlFor="global-content-search">Search the island guide</label>
          <input ref={input} id="global-content-search" value={query} placeholder="Try Ella, train journeys or wildlife"
            onChange={event => selectQuery(event.target.value)} autoComplete="off" role="combobox" aria-autocomplete="list"
            aria-controls="trail-search-results" aria-expanded={results.length > 0}
            aria-activedescendant={results[Math.min(active, results.length - 1)]?.id ? `search-${results[Math.min(active, results.length - 1)].id}` : undefined}
            onKeyDown={event => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const next = Math.max(0, Math.min(results.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)));
                setActive(next);
                list.current?.querySelectorAll('a')[next]?.scrollIntoView({ block: 'nearest' });
              }
            }} />
          <button type="button" aria-label="Close search" onClick={() => setOpen(false)}><X size={21} /></button>
        </form>
        {!term && history.length > 0 && <div className="search-history"><span>Recent searches</span>{history.map(value =>
          <button type="button" key={value} onClick={() => { selectQuery(value); input.current?.focus(); }}>{value}</button>)}</div>}
        <p className="search-count" role="status">{term ? `${results.length}${results.length === 20 ? '+' : ''} matching results` : 'Featured destinations'}</p>
        <div className="trail-search-results" id="trail-search-results" role="listbox" aria-label="Search results" ref={list}>
          {results.map((item, i) => <Link key={item.id} id={`search-${item.id}`} role="option" aria-selected={Math.min(active, results.length - 1) === i}
            to={item.to} onClick={remember} viewTransition>
            {item.image && <img src={item.image} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
            <span><small>{item.kind}{item.location && ` · ${item.location}`}</small><strong>{item.title}</strong></span><ArrowUpRight size={17} />
          </Link>)}
        </div>
        {results.length === 0 && <p>{term ? 'No matches. Try a different place or interest.' : 'Published destinations will appear here when the island guide is available.'}</p>}
      </div>}
    </dialog>
  </>;
}
