import { useState } from 'react';
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Compass, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Place } from '../data/travelPlaces';
import { imagePath, landscapes } from './sceneData';

export default function CinematicHero({ home, places, reduced }: {
  home: Record<string, string>; places: Place[]; reduced: boolean;
}) {
  const [index, setIndex] = useState(0);
  const scene = landscapes[index];
  const destination = places.find(place => place.slug === scene.slug);
  const motion = !reduced;
  const customCover = home.heroImage && !home.heroImage.endsWith('/images/sigiriya-hero.webp') ? home.heroImage : undefined;
  const photo = (index === 0 && customCover) || imagePath(scene.image);
  const change = (next: number) => setIndex(next);
  const back = () => change((index + landscapes.length - 1) % landscapes.length);
  const next = () => change((index + 1) % landscapes.length);
  return <section className={`living-hero mood-${scene.mood} ${index === 0 && !customCover ? 'sigiriya-composition' : ''}`} data-motion="false">
    <div className="living-art" aria-hidden="true">
      <img key={photo} className="living-photo" src={photo} alt="" fetchPriority={index === 0 ? 'high' : 'auto'} />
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
      <div className="living-dock">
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

      </div>
    </div>
  </section>;
}
