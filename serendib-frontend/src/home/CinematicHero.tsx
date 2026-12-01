import { RenderFallback } from './RenderFallback';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Compass, MapPin, Pause, Play, Search, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandMark from '../components/BrandMark';
import type { Place } from '../data/travelPlaces';
import type { CameraInput } from './LivingLandscape';
import { useVisible, type GraphicsPreference, type Quality } from './graphics';
import { imagePath, landscapes } from './sceneData';
import { islandOutline } from './outline';

const LivingLandscape = lazy(() => import('./LivingLandscape'));
const INTRO_KEY = 'ceylon-opening-seen';
let seenInTab = false;

function showOpening() {
  try { return !seenInTab && !sessionStorage.getItem(INTRO_KEY); }
  catch { return !seenInTab; }
}

export default function CinematicHero({ home, places, quality, reduced, preference, choose, software, playing, togglePlaying }: {
  home: Record<string, string>; places: Place[]; quality: Quality; reduced: boolean;
  software: boolean; preference: GraphicsPreference; choose: (quality: GraphicsPreference) => void;
  playing: boolean; togglePlaying: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [opening, setOpening] = useState(() => !reduced && playing && showOpening());
  const [settings, setSettings] = useState(false);
  const [sceneHover, setSceneHover] = useState(false);
  const [sceneFocus, setSceneFocus] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const input = useRef<CameraInput>({ x: 0, y: 0, scroll: 0 });
  const visible = useVisible(hero);
  const scene = landscapes[index];
  const destination = places.find(place => place.slug === scene.slug);
  const motion = visible && playing && !reduced;
  const customCover = home.heroImage && !home.heroImage.endsWith('/images/sigiriya-hero.webp') ? home.heroImage : undefined;
  const photo = (i: number) => (i === 0 && customCover) || imagePath(landscapes[i].image);
  const desktopArt = photo(index);
  const [readyForGraphics, setReadyForGraphics] = useState(false);

  useEffect(() => {
    if (!visible || quality === 'low') return;
    const timer = window.setTimeout(() => setReadyForGraphics(true), 220);
    return () => clearTimeout(timer);
  }, [visible, quality]);
  const intro = opening && !reduced && playing;

  useEffect(() => {
    if (!intro) return;
    seenInTab = true;
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* Tab-level memory is sufficient. */ }
    const timer = setTimeout(() => setOpening(false), 1800);
    return () => clearTimeout(timer);
  }, [intro]);

  useEffect(() => {
    if (!motion || sceneHover || sceneFocus || intro || settings) return;
    const timer = setTimeout(() => {
      setPrevious(index);
      setIndex((index + 1) % landscapes.length);
    }, 14000);
    return () => clearTimeout(timer);
  }, [index, motion, sceneHover, sceneFocus, intro, settings]);

  useEffect(() => {
    if (previous === null) return;
    const timer = setTimeout(() => setPrevious(null), 950);
    return () => clearTimeout(timer);
  }, [index, previous]);

  useEffect(() => {
    const element = hero.current;
    if (!motion || !element) {
      element?.style.setProperty('--hero-travel', '0');
      input.current.scroll = 0;
      return;
    }
    let disposed = false;
    let cleanup: (() => void) | undefined;
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      const trigger = ScrollTrigger.create({
        trigger: element, start: 'top top', end: 'bottom top',
        onUpdate: ({ progress }) => {
          element.style.setProperty('--hero-travel', String(progress));
          input.current.scroll = progress;
        },
      });
      cleanup = () => trigger.kill();
    }).catch(() => undefined);
    return () => { disposed = true; cleanup?.(); };
  }, [motion]);

  function change(next: number) {
    if (next === index) return;
    setPrevious(index);
    setIndex(next);
  }

  const back = () => change((index + landscapes.length - 1) % landscapes.length);
  const next = () => change((index + 1) % landscapes.length);

  return <section ref={hero} className={`living-hero mood-${scene.mood} ${index === 0 && !customCover ? 'sigiriya-composition' : ''}`} data-motion={motion} data-quality={quality}
    onPointerMove={event => {
      if (!motion || (event.pointerType === 'touch' && event.buttons === 0)) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = .5 - (event.clientY - bounds.top) / bounds.height;
      input.current = { ...input.current, x, y };
      event.currentTarget.style.setProperty('--hero-x', `${x * 10}px`);
      event.currentTarget.style.setProperty('--hero-y', `${y * 7}px`);
    }}
    onPointerLeave={event => {
      input.current = { ...input.current, x: 0, y: 0 };
      event.currentTarget.style.removeProperty('--hero-x');
      event.currentTarget.style.removeProperty('--hero-y');
    }}>
    <div className="living-art" aria-hidden="true">
      {previous !== null && playing && !reduced && <img className="living-photo" src={photo(previous)} alt="" />}
      <img key={desktopArt} className={`living-photo ${previous !== null ? 'scene-arriving' : ''}`} src={desktopArt} alt=""
        fetchPriority={index === 0 ? 'high' : 'auto'} />
      {visible && readyForGraphics && quality !== 'low' && <RenderFallback key={desktopArt}>
        <Suspense fallback={null}><LivingLandscape image={desktopArt} mood={scene.mood} input={input} quality={quality} playing={motion} software={software} /></Suspense>
      </RenderFallback>}
      <div className="living-mist" />
      <div className="living-shade" />
    </div>
    <div className="living-inner">
      <div className="living-copy">
        <p className="living-kicker"><span />{home.heroKicker || 'SRI LANKA · INDIAN OCEAN'}</p>
        <h1>
          <span><span>{home.heroLine1 || 'A small island.'}</span></span>
          <span><em>{home.heroLine2 || 'A thousand'}</em></span>
          <span><em>{home.heroLine3 || 'ways to feel it.'}</em></span>
        </h1>
        <p>{home.heroSubtitle || 'Find the quiet beach, the train window seat, and the places you’ll remember years from now.'}</p>
        <div className="living-actions">
          <button className="living-primary" type="button" onClick={() => document.getElementById('discover')?.scrollIntoView({ behavior: motion ? 'smooth' : 'instant' })}>
            <Compass size={18} /> Explore the island <ArrowRight size={17} className="living-action-arrow" />
          </button>
          <button className="living-secondary" type="button" onClick={() => window.dispatchEvent(new Event('ceylon-open-search'))}><Search size={18} /> Find a place</button>
        </div>
      </div>
      <div className="living-caption" key={scene.slug}>
        <MapPin size={17} />
        <div>
          {destination ? <Link to={`/destinations/${destination.id}`} viewTransition>{destination.name}</Link> : <button className="scene-search-link" type="button" onClick={() => window.dispatchEvent(new CustomEvent('ceylon-open-search', { detail: scene.label }))}>{scene.label}</button>}
          <small>{index === 0 && customCover ? home.heroCaption : scene.caption}</small>
        </div>
      </div>
      <div className="living-dock" onPointerEnter={() => setSceneHover(true)} onPointerLeave={() => setSceneHover(false)}
        onFocus={() => setSceneFocus(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSceneFocus(false); }}>
        <div className="scene-stepper">
          <button type="button" aria-label="Previous landscape" onClick={back}><ChevronLeft size={20} /></button>
          <label className="scene-choice">
            <select aria-label="Landscape" value={index} onChange={event => change(Number(event.target.value))}>
              {landscapes.map((item, i) => <option key={item.slug} value={i}>{String(i + 1).padStart(2, '0')} · {item.label}</option>)}
            </select>
          </label>
          <button type="button" aria-label="Next landscape" onClick={next}><ChevronRight size={20} /></button>
        </div>
        <button className="living-scroll" type="button" onClick={() => document.getElementById('discover')?.scrollIntoView({ behavior: motion ? 'smooth' : 'instant' })}><ArrowDown size={17} /> Scroll to discover</button>
        <div className="scene-options">
          <button type="button" disabled={reduced} aria-label={playing ? 'Pause animation and transitions' : 'Play animation and transitions'} aria-pressed={!playing} onClick={togglePlaying}>
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button type="button" aria-expanded={settings} aria-controls="graphics-settings" aria-label="Graphics settings" onClick={() => setSettings(!settings)}><Settings2 size={18} /></button>
          {settings && <div className="graphics-settings" id="graphics-settings" onKeyDown={event => { if (event.key === 'Escape') setSettings(false); }}>
            <label htmlFor="graphics-quality">Graphics quality</label>
            <select id="graphics-quality" value={preference} onChange={event => choose(event.target.value as GraphicsPreference)}>
              <option value="auto">Automatic</option><option value="high">High</option><option value="balanced">Balanced</option><option value="low">Low</option>
            </select>
            <small>{reduced ? 'Reduced motion is enabled' : `${quality[0].toUpperCase()}${quality.slice(1)} rendering`}</small>
          </div>}
        </div>
      </div>
    </div>
    {intro && <div className="living-opening">
      <BrandMark className="opening-mark" />
      <svg viewBox="0 0 112 180" aria-hidden="true"><path d={islandOutline} /></svg>
      <button type="button" onClick={() => setOpening(false)}>Skip introduction</button>
    </div>}
  </section>;
}
