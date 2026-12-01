import { ArrowRight, Binoculars, ChevronLeft, ChevronRight, Landmark, Mountain, Waves } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Place } from '../data/travelPlaces';
import type { Experience } from '../data/siteContent';
import { destinationPhoto, imagePath } from './sceneData';

const chapters = [
  { title: 'Into the', emphasis: 'mountains.', id: 'mountains', icon: Mountain, image: 'ella',
    description: 'Tea slopes, cloud forests and a railway that takes the long way through the hills.',
    slugs: ['ella', 'nuwara-eliya', 'horton-plains', 'kandy'] },
  { title: 'Follow', emphasis: 'the coast.', id: 'coast', icon: Waves, image: 'mirissa',
    description: 'A morning in the surf, an afternoon in the shade, and the ocean never far away.',
    slugs: ['mirissa', 'trincomalee', 'arugam-bay'] },
  { title: 'Into', emphasis: 'the wild.', id: 'wild', icon: Binoculars, image: 'minneriya',
    description: 'Listen for the rainforest, then watch the dry-zone grasslands come to life.',
    slugs: ['minneriya', 'yala', 'sinharaja'] },
  { title: 'Discover', emphasis: 'our heritage.', id: 'heritage', icon: Landmark, image: 'galle-fort',
    description: 'Climb a rock citadel, follow a sea wall and find the stories still carried by old stones.',
    slugs: ['galle-fort', 'sigiriya', 'jaffna', 'anuradhapura', 'polonnaruwa'] },
];

function Chapter({ chapter, places }: { chapter: typeof chapters[number]; places: Place[] }) {
  const entries = chapter.slugs.flatMap(slug => {
    const place = places.find(place => place.slug === slug);
    return place ? [place] : [];
  });
  const [selectedId, select] = useState<number>();
  const current = entries.find(place => place.id === selectedId) ?? entries[0];
  const picture = current && destinationPhoto(current.slug, current.imageUrl);
  return <section id={chapter.id} className={`living-chapter chapter-${chapter.id}`}>
    <div className="chapter-photo">
      <img key={picture} src={picture || imagePath(chapter.image)} alt="" loading="lazy" decoding="async"
        onError={event => { event.currentTarget.hidden = true; }} />
    </div>
    <div className="chapter-copy">
      <chapter.icon size={26} strokeWidth={1.35} />
      <h2>{chapter.title} <em>{chapter.emphasis}</em></h2>
      <p>{chapter.description}</p>
      {entries.length > 1 && <div className="chapter-places" aria-label={`Places in ${chapter.id}`}>
        {entries.map(place => <button key={place.id} type="button" aria-pressed={current?.id === place.id} onClick={() => select(place.id)}>{place.name}</button>)}
      </div>}
      {current && <div key={current.id} className="chapter-destination">
        <p>{current.shortDescription}</p>
        <Link to={`/destinations/${current.id}`} viewTransition>Explore {current.name} <ArrowRight size={16} /></Link>
      </div>}
    </div>
  </section>;
}

export function JourneyChapters({ places, playing }: { places: Place[]; playing: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!playing || !root.current) return;
    const sections = Array.from(root.current.querySelectorAll<HTMLElement>('.living-chapter'));
    let active = true;
    let detach: (() => void) | undefined;
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (!active) return;
      gsap.registerPlugin(ScrollTrigger);
      const scope = gsap.context(() => {
        sections.forEach(section => {
          gsap.fromTo(section, { '--chapter-pan': '-5%' }, {
            '--chapter-pan': '5%', ease: 'none',
            scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: .35 },
          });
        });
      }, root.current ?? undefined);
      detach = () => scope.revert();
    }).catch(() => undefined);
    return () => { active = false; detach?.(); };
  }, [playing]);

  return <div className="living-journey" ref={root}>
    {chapters.map(chapter => <Chapter key={chapter.id} chapter={chapter} places={places} />)}
  </div>;
}

export function ExperienceGallery({ items, places }: { items: Experience[]; places: Place[] }) {
  const [selectedId, select] = useState<string>();
  const rail = useRef<HTMLDivElement>(null);
  const current = items.find(item => item.id === selectedId) ?? items[0];
  if (!current) return null;
  const place = places.find(place => place.id === current.destinationId);
  const image = place ? destinationPhoto(place.slug, current.image || place.imageUrl) : current.image;
  return <section className="living-experiences" id="island-experiences">
    {image && <img className="experience-backdrop" src={image} key={image} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
    <div className="experience-content">
      <div className="living-section-head"><div><p className="trail-eyebrow">Island experiences</p><h2>Make it <em>your journey.</em></h2></div>
        <Link to="/experiences">All experiences <ArrowRight size={17} /></Link></div>
      <article className="experience-spotlight" key={current.id}>
        <small>{current.location}{current.duration && ` · ${current.duration}`}</small>
        <h3>{current.title}</h3><p>{current.description}</p>
      </article>
      <div className="experience-carousel-controls">
        <button type="button" aria-label="Scroll experiences left" onClick={() => rail.current?.scrollBy({ left: -250 })}><ChevronLeft size={20} /></button>
        <div className="experience-rail" ref={rail} aria-label="Choose an experience">
          {items.map(item => <button key={item.id} type="button" aria-pressed={item.id === current.id} onClick={() => select(item.id)}>{item.title}</button>)}
        </div>
        <button type="button" aria-label="Scroll experiences right" onClick={() => rail.current?.scrollBy({ left: 250 })}><ChevronRight size={20} /></button>
      </div>
    </div>
  </section>;
}
