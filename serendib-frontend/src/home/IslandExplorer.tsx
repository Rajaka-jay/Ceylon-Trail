import { RenderFallback } from './RenderFallback';
import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bookmark, Compass, Layers2, Map, MapPin, Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Place } from '../data/travelPlaces';
import { useVisible, type Quality } from './graphics';
import { coast, districts, flatPosition, inRing, markerFor, pointLabel, provinces, ringPath } from './islandGeography';
import { destinationPhoto } from './sceneData';

const IslandTerrain = lazy(() => import('./IslandTerrain'));
const outline = coast.map(ringPath).join(' ');

export default function IslandExplorer({ places, saved, toggleSave, addToRoute, quality, playing }: {
  places: Place[]; saved: number[]; toggleSave: (id: number) => void;
  addToRoute: (id: number) => void; quality: Quality; playing: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const visible = useVisible(section, '120px');
  const [flat, setFlat] = useState(false);
  const [selection, setSelection] = useState<number>();
  const [layer, setLayer] = useState('provinces');
  const [areaName, setAreaName] = useState('');
  const [angle, setAngle] = useState(-.13);
  const [zoom, setZoom] = useState(1);
  const areas = layer === 'provinces' ? provinces : districts;
  const area = areas.find(value => value.name === areaName);
  const markers = useMemo(() => places.flatMap(markerFor), [places]);
  const inArea = area ? markers.filter(marker => area.rings.some(ring => inRing(marker.coordinates, ring))) : markers;
  const selected = inArea.find(marker => marker.place.id === selection) ?? inArea.find(marker => marker.place.slug === 'sigiriya') ?? inArea[0];
  const detail = selected?.place;
  const picture = detail && destinationPhoto(detail.slug, detail.imageUrl);
  const terrain = quality !== 'low' && !flat;
  const zoomBy = (delta: number) => setZoom(zoom => Math.min(1.65, Math.max(.9, zoom + delta)));

  const map2d = <div className="island-flat">
    <svg viewBox="0 0 290 395" role="img" aria-label="Map of Sri Lanka">
      <defs>
        <linearGradient id="island-ink" x2="50%" y2="100%"><stop stopColor="#6f937b" /><stop offset="1" stopColor="#b1a474" /></linearGradient>
        <pattern id="island-grid" width="21" height="21" patternUnits="userSpaceOnUse"><path d="M21,0H0V21" fill="none" stroke="#e0f2e5" strokeOpacity=".12" /></pattern>
      </defs>
      <path d="M0 0H290V395H0Z" fill="url(#island-grid)" />
      <g transform={`translate(145 197) scale(${zoom}) translate(-145 -197)`}>
        <path d={outline} fill="url(#island-ink)" stroke="#d2ceab" strokeWidth=".85" />
        {areas.map(item => <path key={item.name} d={item.rings.map(ringPath).join(' ')} fill={item === area ? '#dfc180' : 'none'}
          fillOpacity=".42" stroke={item === area ? '#f9e2a4' : '#183f43'} strokeOpacity=".6" strokeWidth=".48" />)}
        {inArea.map(({ place, coordinates }) => {
          const [x, y] = flatPosition(coordinates);
          return <g key={place.id} className="flat-map-pin" transform={`translate(${x} ${y})`} role="button" tabIndex={0}
            aria-label={place.name} aria-pressed={selected?.place.id === place.id} onClick={() => setSelection(place.id)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelection(place.id); }
            }}>
            <circle r="10" fill="transparent" />
            <circle r={selected?.place.id === place.id ? 5.5 : 3.1} fill="#ffe5a9" stroke="#172e32" strokeWidth="1.4" />
          </g>;
        })}
      </g>
    </svg>
  </div>;

  return <section className="island-explorer" ref={section}>
    <div className="living-section-head">
      <div><p className="trail-eyebrow"><Compass size={17} /> The island atlas</p><h2>Discover <em>the island.</em></h2></div>
      <p>From the northern peninsula to the southern shore. Pick a marker or browse by region to start shaping your route.</p>
    </div>
    <div className="island-console">
      <div className="island-display">
        <div className="atlas-north" aria-hidden="true"><Compass size={27} strokeWidth={1.2} /><span>N</span></div>
        {terrain && visible ? <RenderFallback fallback={map2d}>
          <Suspense fallback={map2d}>
            {map2d}
            <IslandTerrain markers={inArea} selected={selected} choose={setSelection} angle={angle} zoom={zoom}
              playing={playing && visible} region={area?.rings} />
          </Suspense>
        </RenderFallback> : map2d}
        <div className="atlas-controls" aria-label="Map controls">
          {quality !== 'low' && <button type="button" aria-label={flat ? 'Switch to 3D map' : 'Switch to 2D map'} onClick={() => setFlat(!flat)}>{flat ? <Layers2 size={17} /> : <Map size={17} />}</button>}
          {terrain && <>
            <button type="button" aria-label="Rotate map left" onClick={() => setAngle(angle => angle - .24)}><RotateCcw size={17} /></button>
            <button type="button" aria-label="Rotate map right" onClick={() => setAngle(angle => angle + .24)}><RotateCw size={17} /></button>
          </>}
          <button type="button" aria-label="Zoom in" disabled={zoom >= 1.65} onClick={() => zoomBy(.15)}><Plus size={18} /></button>
          <button type="button" aria-label="Zoom out" disabled={zoom <= .9} onClick={() => zoomBy(-.15)}><Minus size={18} /></button>
        </div>
        <div className="atlas-map-label" aria-hidden="true">I N D I A N&nbsp;&nbsp; O C E A N</div>
      </div>
      <div className="atlas-panel">
        <div className="atlas-region"><label>Boundary layer<select aria-label="Boundary layer" value={layer} onChange={event => { setLayer(event.target.value); setAreaName(''); }}>
          <option value="provinces">Provinces</option><option value="districts">Districts</option>
        </select></label>
        <label>Region<select aria-label="Region" value={areaName} onChange={event => setAreaName(event.target.value)}>
          <option value="">All regions</option>{areas.map(item => <option key={item.name}>{item.name}</option>)}
        </select></label></div>
        <label>Destination<select aria-label="Destination" value={detail?.id ?? ''} onChange={event => setSelection(Number(event.target.value))}>
          {!inArea.length && <option value="">No mapped destinations</option>}
          {inArea.map(({ place }) => <option key={place.id} value={place.id}>{place.name}</option>)}
        </select></label>
        {detail && selected ? <article key={detail.id} className="atlas-detail">
          {picture && <img key={picture} src={picture} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
          <small><MapPin size={13} /> {pointLabel(selected.coordinates)}</small>
          <h3>{detail.name}</h3>
          <p>{detail.shortDescription}</p>
          <div className="atlas-actions">
            <Link to={`/destinations/${detail.id}`} viewTransition>View destination <ArrowRight size={15} /></Link>
            <button type="button" aria-pressed={saved.includes(detail.id)} onClick={() => toggleSave(detail.id)} aria-label={saved.includes(detail.id) ? 'Remove saved destination' : 'Save destination'}><Bookmark size={17} fill={saved.includes(detail.id) ? 'currentColor' : 'none'} /></button>
            <button type="button" onClick={() => addToRoute(detail.id)}>Add to trip</button>
          </div>
        </article> : <p className="atlas-empty">No published destinations with coordinates in this region. Try another region or browse the full guide.</p>}
        <a className="atlas-credits" href={`${import.meta.env.BASE_URL}images/CREDITS.md`}>Map and image credits</a>
      </div>
    </div>
  </section>;
}
