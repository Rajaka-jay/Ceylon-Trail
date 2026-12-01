import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Compass, MapPin } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandMark from '../components/BrandMark';
import PlannerWorkspace from '../components/PlannerWorkspace';
import { places, type Place } from '../data/travelPlaces';
import { experienceItems, journeys, pageSettings } from '../data/siteContent';
import { guides } from '../data/guides';
import { PLAN_CHANGED, savePlannerRoute } from '../domain/plannerSketch';
import { useSavedPlaces } from '../hooks/useSavedPlaces';
import { toggleSavedPlace } from '../api/savedPlaces';
import CinematicHero from './CinematicHero';
import CinematicNavigation from './CinematicNavigation';
import DestinationStoryLink from './DestinationStoryLink';
import { ExperienceGallery, JourneyChapters } from './JourneyChapters';
import { useGraphics, useVisible } from './graphics';
import { destinationPhoto, imagePath } from './sceneData';
import './living.css';

const IslandExplorer = lazy(() => import('./IslandExplorer'));

function readRoute(): number[] {
  try { return JSON.parse(localStorage.getItem('ceylon-trail-plan') ?? '[]') as number[]; }
  catch { return []; }
}

function DestinationShowcase({ saved }: { saved: number[] }) {
  const [category, setCategory] = useState('');
  const [expanded, setExpanded] = useState(false);
  const categories = Array.from(new Map(places.map(place => [place.category.id, place.category])).values());
  const filtered = category ? places.filter(place => place.category.slug === category) : places;
  const shown = expanded ? filtered : filtered.slice(0, 5);
  return <section className="living-showcase" id="places">
    <div className="living-section-head">
      <div><p className="trail-eyebrow"><MapPin size={16} /> Places to go</p><h2>Find your <em>kind of island.</em></h2></div>
      <Link to="/locations">All locations <ArrowUpRight size={16} /></Link>
    </div>
    <div className="showcase-filters" aria-label="Filter destinations">
      <button type="button" aria-pressed={!category} onClick={() => setCategory('')}>Everything</button>
      {categories.map(item => <button key={item.id} type="button" aria-pressed={category === item.slug} onClick={() => setCategory(item.slug)}>{item.name}</button>)}
    </div>
    <div className="showcase-grid">
      {shown.map(place => {
        const image = destinationPhoto(place.slug, place.imageUrl);
        const active = saved.includes(place.id);
        return <article key={place.id} className={`trail-showcase-card tilt-card ${image ? 'has-photo' : ''}`}>
          {image && <img key={image} src={image} alt="" loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />}
          <button type="button" aria-label={active ? `Remove ${place.name} from saved` : `Save ${place.name}`} aria-pressed={active}
            onClick={() => toggleSavedPlace(place.id)}><Bookmark size={18} fill={active ? 'currentColor' : 'none'} /></button>
          <DestinationStoryLink id={place.id}>
            <small>{place.location}</small><h3>{place.name}</h3><span>{place.category.name}</span><ArrowUpRight size={20} />
          </DestinationStoryLink>
        </article>;
      })}
    </div>
    {!shown.length && <p>No destinations are currently published in this category.</p>}
    {filtered.length > 5 && <button type="button" className="showcase-more" onClick={() => setExpanded(!expanded)}>{expanded ? 'Show featured places' : `Show all ${filtered.length} places`}</button>}
  </section>;
}

export default function HomePage() {
  const home = pageSettings.home ?? {};
  const location = useLocation();
  const navigate = useNavigate();
  const { ids } = useSavedPlaces();
  const { quality, reduced, preference, choose, software } = useGraphics();
  const [paused, setPaused] = useState(false);
  const [planned, setPlanned] = useState(readRoute);
  const [planner, setPlanner] = useState(() => new URLSearchParams(location.search).get('planner') === '1');
  const atlas = useRef<HTMLDivElement>(null);
  const atlasVisible = useVisible(atlas, '850px');
  const [atlasLoaded, setAtlasLoaded] = useState(false);
  const progress = useRef<HTMLDivElement>(null);
  const playing = !paused && !reduced;
  const section = new URLSearchParams(location.search).get('section');

  useEffect(() => {
    if (!atlasVisible && section !== 'discover' && 'IntersectionObserver' in window) return;
    const frame = requestAnimationFrame(() => setAtlasLoaded(true));
    return () => cancelAnimationFrame(frame);
  }, [atlasVisible, section]);

  useEffect(() => {
    const sync = () => setPlanned(readRoute());
    window.addEventListener(PLAN_CHANGED, sync);
    return () => window.removeEventListener(PLAN_CHANGED, sync);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedSection = params.get('section');
    const frame = window.requestAnimationFrame(() => {
      if (params.get('planner') === '1') { setPlanner(true); navigate('/', { replace: true }); }
      if (requestedSection) {
        document.getElementById(requestedSection)?.scrollIntoView({ behavior: 'instant' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.search, navigate]);

  useEffect(() => {
    const update = () => {
      const length = document.documentElement.scrollHeight - window.innerHeight;
      progress.current?.style.setProperty('--reading-progress', String(length > 0 ? window.scrollY / length : 0));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  function addToRoute(id: number) {
    const current = readRoute();
    if (!current.includes(id)) savePlannerRoute([...current, id]);
    setPlanner(true);
  }

  return <div className="living-trail" data-playing={playing}>
    <div className="living-progress" ref={progress} aria-hidden="true" />
    <CinematicNavigation count={ids.length} onPlan={() => setPlanner(true)} playing={playing} />
    <main id="top">
      <CinematicHero home={home} places={places} quality={quality} reduced={reduced} preference={preference} choose={choose} software={software}
        playing={playing} togglePlaying={() => setPaused(!paused)} />
      <div id="discover" ref={atlas}>
        {atlasLoaded ? <Suspense fallback={<div className="atlas-loading" role="status">Opening the island atlas…</div>}>
          <IslandExplorer places={places} saved={ids} toggleSave={toggleSavedPlace} addToRoute={addToRoute} quality={quality} playing={playing} />
        </Suspense> : <div className="atlas-loading" />}
      </div>
      <JourneyChapters places={places} playing={playing} />
      <DestinationShowcase saved={ids} />
      <ExperienceGallery items={experienceItems} places={places} />
      {journeys.length > 0 && <section className="living-editorial" id="journeys">
        <div className="living-section-head"><div><p className="trail-eyebrow">Suggested routes</p><h2>Journeys, <em>taking shape.</em></h2></div></div>
        <div>{journeys.map(journey => <article key={journey.title}>
          <span>{journey.days}</span><div><h3>{journey.title}</h3><p>{journey.route}</p></div>
          <button type="button" onClick={() => setPlanner(true)}>Open planner <ArrowRight size={16} /></button>
        </article>)}</div>
      </section>}
      <section className="living-editorial notes-editorial" id="field-notes">
        <div className="living-section-head"><div><p className="trail-eyebrow">Field notes</p><h2>Before <em>you go.</em></h2></div><Link to="/guides">Read the field notes <ArrowUpRight size={16} /></Link></div>
        <div>{guides.map(guide => <article key={guide.id}><div><h3>{guide.title}</h3><p>{guide.excerpt}</p></div>
          <Link to={`/guides/${guide.slug}`}>Read guide <ArrowRight size={16} /></Link>
        </article>)}</div>
      </section>
      <section className="living-finale" id="planner">
        <img src={home.plannerImage && !home.plannerImage.includes('cdn.kimkim.com') ? home.plannerImage : imagePath('ella')} alt="" loading="lazy" />
        <div><p className="trail-eyebrow"><Compass size={18} /> Your journey begins</p>
          <h2>{home.plannerTitle || 'Somewhere between'}<br /><em>{home.plannerEmphasis || 'a plan and a detour.'}</em></h2>
          <p>{home.plannerDescription || 'Choose your places and sketch a route through the island.'}</p>
          <button type="button" className="living-primary" onClick={() => setPlanner(true)}>Build my island route <ArrowRight size={17} /></button>
        </div>
      </section>
    </main>
    <footer className="living-footer">
      <Link to="/" className="living-brand"><BrandMark className="living-emblem" /><span>CEYLON TRAIL<small>THE ISLAND, WELL FOUND</small></span></Link>
      <nav aria-label="Footer"><Link to="/about">About</Link><Link to="/travel-desk">Travel tools</Link><Link to="/guides">Field notes</Link><a href={`${import.meta.env.BASE_URL}images/CREDITS.md`}>Credits</a></nav>
      <small>© 2026 Ceylon Trail</small>
    </footer>
    {planner && <PlannerWorkspace places={places} initial={planned.map(id => places.find(p => p.id === id)).filter((place): place is Place => Boolean(place))} onClose={() => setPlanner(false)} />}
  </div>;
}
