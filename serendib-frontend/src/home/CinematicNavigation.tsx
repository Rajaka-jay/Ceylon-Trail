import { ArrowUpRight, Bookmark, Menu, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BrandMark from '../components/BrandMark';
import UserAccountLink from '../components/UserAccountLink';

export default function CinematicNavigation({ count, onPlan, playing }: { count: number; onPlan: () => void; playing: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 35);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);

  function section(id: string) {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: playing ? 'smooth' : 'instant' });
  }

  function openSearch() {
    setOpen(false);
    window.dispatchEvent(new Event('ceylon-open-search'));
  }

  return <header className={`living-header ${scrolled ? 'is-compact' : ''}`} onKeyDown={event => {
    if (event.key === 'Escape' && open) { setOpen(false); menu.current?.focus(); }
  }}>
    <Link to="/" className="living-brand" aria-label="Ceylon Trail home" onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
      <BrandMark className="living-emblem" />
      <span>CEYLON TRAIL<small>THE ISLAND, WELL FOUND</small></span>
    </Link>
    <nav id="living-navigation" className={open ? 'living-nav is-open' : 'living-nav'} aria-label="Main navigation">
      <button type="button" onClick={() => section('discover')}>Discover</button>
      <Link to="/locations" onClick={() => setOpen(false)}>Locations</Link>
      <button type="button" onClick={() => section('journeys')}>Journeys</button>
      <Link to="/experiences" onClick={() => setOpen(false)}>Experiences</Link>
      <Link to="/travel-desk" onClick={() => setOpen(false)}>Travel desk</Link>
      <Link to="/trips" onClick={() => setOpen(false)}>My trips</Link>
      <button type="button" onClick={() => section('field-notes')}>Field notes</button>
      <button type="button" className="mobile-plan" onClick={openSearch}>Find a place</button>
      <button type="button" className="mobile-plan" onClick={() => { setOpen(false); onPlan(); }}>Plan my trip</button>
    </nav>
    <div className="living-header-actions">
      {scrolled && <button className="living-nav-search" type="button" aria-label="Find a place" onClick={openSearch}><Search size={18} /></button>}
      <Link className="living-bookmark" to="/saved" aria-label={`Saved places (${count})`}><Bookmark size={19} /><span>{count || ''}</span></Link>
      <UserAccountLink />
      <button className="living-plan" type="button" onClick={onPlan}>Plan my trip <ArrowUpRight size={15} /></button>
      <button className="living-menu" ref={menu} type="button" aria-expanded={open} aria-controls="living-navigation"
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setOpen(!open)}>
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
    </div>
  </header>;
}
