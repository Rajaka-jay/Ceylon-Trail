import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Landmark, Waves, Leaf, Binoculars, Mountain, Compass, ExternalLink, MapPin, Minus, Navigation, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { savePlannerRoute } from "../domain/plannerSketch";
import { storedCoordinates } from "../domain/geography";
import { toggleSavedPlace } from "../api/savedPlaces";
import type { Place } from "../data/travelPlaces";

type Props = { selectedId?:number; onSelect?:(id:number)=>void; workspace?:boolean; itinerary: Place[]; showDirections?: boolean; fullPage?: boolean; eyebrow?: string; title?: string };
type Point = { x: number; y: number };
type GeoPoint = { longitude: number; latitude: number };
type MapView = GeoPoint & { zoom: number };
type Tile = { key: string; src: string; left: number; top: number };
type PlaceKind = "culture" | "beach" | "nature" | "wildlife" | "adventure";

const TILE_SIZE = 256;
const TILE_URL = "https://tile.openstreetmap.org";
const initialView: MapView = { longitude: 80.72, latitude: 7.82, zoom: 7 };

function toWorld(point: GeoPoint, zoom: number): Point {
  const scale = TILE_SIZE * 2 ** zoom;
  const latitude = Math.max(-85.0511, Math.min(85.0511, point.latitude)) * Math.PI / 180;
  return {
    x: ((point.longitude + 180) / 360) * scale,
    y: ((1 - Math.log(Math.tan(latitude) + 1 / Math.cos(latitude)) / Math.PI) / 2) * scale,
  };
}

function fromWorld(point: Point, zoom: number): GeoPoint {
  const scale = TILE_SIZE * 2 ** zoom;
  const longitude = point.x / scale * 360 - 180;
  const n = Math.PI - 2 * Math.PI * point.y / scale;
  return { longitude, latitude: 180 / Math.PI * Math.atan(Math.sinh(n)) };
}

function getPlaceKind(place: Place): PlaceKind {
  const details = [place.category?.name ?? "", ...place.tags].join(" ").toLowerCase();
  if (/wildlife|safari|animal|bird/.test(details)) return "wildlife";
  if (/beach|coast|surf|diving|sea/.test(details)) return "beach";
  if (/culture|heritage|history|temple/.test(details)) return "culture";
  if (/adventure|hiking|trek|climb/.test(details)) return "adventure";
  return "nature";
}

const icons={culture:Landmark,beach:Waves,nature:Leaf,wildlife:Binoculars,adventure:Mountain};
function PlaceEmoji({kind}:{kind:PlaceKind}){const Icon=icons[kind];return <Icon size={20} strokeWidth={1.8} aria-hidden="true"/>;}

function googleDirectionsFor(place: Place) {
  const point = storedCoordinates(place)!;
  const parameters = new URLSearchParams({
    api: "1",
    destination: `${point.latitude},${point.longitude}`,
    travelmode: "driving",
  });
  return `https://www.google.com/maps/dir/?${parameters.toString()}`;
}

function tilesFor(view: MapView, width: number, height: number): Tile[] {
  if (!width || !height) return [];
  const center = toWorld(view, view.zoom);
  const firstX = Math.floor((center.x - width / 2) / TILE_SIZE);
  const lastX = Math.floor((center.x + width / 2) / TILE_SIZE);
  const firstY = Math.floor((center.y - height / 2) / TILE_SIZE);
  const lastY = Math.floor((center.y + height / 2) / TILE_SIZE);
  const tileCount = 2 ** view.zoom;
  const tiles: Tile[] = [];

  for (let tileY = firstY; tileY <= lastY; tileY += 1) {
    if (tileY < 0 || tileY >= tileCount) continue;
    for (let tileX = firstX; tileX <= lastX; tileX += 1) {
      const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
      tiles.push({
        key: `${view.zoom}/${wrappedX}/${tileY}`,
        src: `${TILE_URL}/${view.zoom}/${wrappedX}/${tileY}.png`,
        left: tileX * TILE_SIZE - center.x + width / 2,
        top: tileY * TILE_SIZE - center.y + height / 2,
      });
    }
  }
  return tiles;
}

export default function TripRouteMap({ selectedId,onSelect,workspace=false,itinerary, showDirections = false, fullPage = false, eyebrow = "YOUR ROUTE, ON THE ISLAND", title = "Places on your map" }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; x: number; y: number; centerX: number; centerY: number } | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [view, setView] = useState(initialView);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [actionStatus, setActionStatus] = useState("");

  useEffect(() => {
    const element = mapRef.current;
    if (!element) return;
    const resize = () => {
      const bounds = element.getBoundingClientRect();
      setViewport({ width: Math.round(bounds.width), height: Math.round(bounds.height) });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const places = useMemo(() => itinerary.filter(place=>storedCoordinates(place)!==null).map((place, index) => ({
    place,
    index,
    point: storedCoordinates(place)!,
    kind: getPlaceKind(place),
  })), [itinerary]);
  const centerWorld = useMemo(() => toWorld(view, view.zoom), [view]);
  const tiles = useMemo(() => tilesFor(view, viewport.width, viewport.height), [view, viewport]);
  const controlled=places.findIndex(p=>p.place.id===selectedId);
  const activeIndex = controlled>=0?controlled:Math.min(selectedIndex, Math.max(0, places.length - 1));
  const selected = places[activeIndex];

  useEffect(()=>{const p=places.find(p=>p.place.id===selectedId);if(!p)return;const frame=requestAnimationFrame(()=>setView(current=>({...current,...p.point})));return()=>cancelAnimationFrame(frame);},[selectedId,places]);

  function selectStop(index: number) {
    setSelectedIndex(index);onSelect?.(places[index].place.id);
    setView(current=>({...current,...places[index].point}));
  }

  function zoomBy(amount: number) {
    setView((current) => ({ ...current, zoom: Math.max(5, Math.min(11, current.zoom + amount)) }));
  }

  function resetView() {
    if(!places.length){setView(initialView);return;}
    const coords=places.map(p=>toWorld(p.point,0));const xs=coords.map(p=>p.x),ys=coords.map(p=>p.y);const center={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2};const spanX=Math.max(1,Math.max(...xs)-Math.min(...xs)),spanY=Math.max(1,Math.max(...ys)-Math.min(...ys));const zoom=Math.max(5,Math.min(10,Math.floor(Math.log2(Math.min(Math.max(1,viewport.width-100)/spanX,Math.max(1,viewport.height-100)/spanY)))));setView({...fromWorld(center,0),zoom});
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest(".trip-map-control, .trip-map-pin")) return;
    if (!mapRef.current) return;
    const center = toWorld(view, view.zoom);
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, centerX: center.x, centerY: center.y };
    mapRef.current.setPointerCapture(event.pointerId);
    setIsDragging(true);
    event.preventDefault();
  }

  function moveMap(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setView((current) => ({
      ...fromWorld({ x: drag.centerX - (event.clientX - drag.x), y: drag.centerY - (event.clientY - drag.y) }, current.zoom),
      zoom: current.zoom,
    }));
  }

  function stopDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
      if (mapRef.current?.hasPointerCapture(event.pointerId)) mapRef.current.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <section className={`trip-route-map${fullPage?" trip-route-map--full-page":""}${workspace?" trip-route-map--workspace":""}`} aria-labelledby="trip-map-title">
      <div className="trip-map-heading">
        <div><p className="section-overline">{eyebrow}</p><h4 id="trip-map-title">{title}</h4></div>
        {!fullPage && <Link className="trip-map-full-page-link" to="/locations">Open full locations map</Link>}
        <span className="trip-map-count"><MapPin size={15} /> {itinerary.length} {itinerary.length === 1 ? "place" : "places"}</span>
      </div>
      {places.length<itinerary.length&&<p className="map-coordinate-warning" role="status">{itinerary.length-places.length} places have no valid stored coordinates. They are omitted from the map until an editor adds coordinates.</p>}
      <div className="trip-map-layout">
        <div
          ref={mapRef}
          className={isDragging ? "trip-map-canvas is-dragging" : "trip-map-canvas"}
          role="region"
          aria-label="Interactive Sri Lanka map showing destinations from your route"
          onPointerDown={startDrag}
          onPointerMove={moveMap}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
        >
          <div className="trip-map-tiles" aria-hidden="true">
            {tiles.map((tile) => <img key={tile.key} src={tile.src} alt="" draggable={false} onLoad={() => setMapReady(true)} onError={() => { setTilesFailed(true); setMapReady(true); }} style={{ left: tile.left, top: tile.top }} />)}
          </div>
          <svg className="planner-route-lines" width="100%" height="100%" aria-hidden="true"><polyline fill="none" stroke="#c8755e" strokeWidth="3" strokeDasharray="8 6" points={places.map(({point})=>{const w=toWorld(point,view.zoom);return `${w.x-centerWorld.x+viewport.width/2},${w.y-centerWorld.y+viewport.height/2}`;}).join(" ")} /></svg>
          {places.map(({ place, index, point, kind }) => {
            const world = toWorld(point, view.zoom);
            const x = world.x - centerWorld.x + viewport.width / 2;
            const y = world.y - centerWorld.y + viewport.height / 2;
            if (x < -40 || y < -40 || x > viewport.width + 40 || y > viewport.height + 40) return null;
            return <button
              type="button"
              key={place.id}
              className={`trip-map-pin trip-map-pin--${kind}${index === activeIndex ? " is-selected" : ""}`}
              style={{ left: x, top: y }}
              onClick={() => selectStop(index)}
              aria-label={`Show ${place.name} on the itinerary`}
              aria-pressed={index === activeIndex}
              title={place.name}
            ><PlaceEmoji kind={kind} /><span className="sr-only">{place.name}</span></button>;
          })}
          <div className="trip-map-controls" aria-label="Map controls">
            <button className="trip-map-control" type="button" onClick={() => zoomBy(1)} title="Zoom in" aria-label="Zoom in"><Plus size={17} /></button>
            <button className="trip-map-control" type="button" onClick={() => zoomBy(-1)} title="Zoom out" aria-label="Zoom out"><Minus size={17} /></button>
            <button className="trip-map-control" type="button" onClick={resetView} title="Fit Sri Lanka" aria-label="Reset map view"><Compass size={16} /></button>
          </div>
          {!mapReady && <div className="trip-map-loading" role="status"><span />Loading Sri Lanka street map…</div>}
          {tilesFailed && <div className="trip-map-error" role="status">Some map tiles could not load. Check your connection to view the full street map.</div>}
          <div className="trip-map-attribution">Map data © OpenStreetMap contributors · ODbL</div>
        </div>
        <div className="trip-map-stops" aria-label="Places in your planned route">
          <div className="trip-map-stop-list">{places.map(({ place, index, kind }) => (
            <div className="trip-map-stop-row" key={place.id}>
              <button type="button" className={index === activeIndex ? "trip-map-stop is-selected" : "trip-map-stop"} onClick={() => selectStop(index)} aria-pressed={index === activeIndex}>
                <span className={`trip-map-stop-icon trip-map-pin--${kind}`}><PlaceEmoji kind={kind} /></span><span><b>{place.name}</b><small>{place.region}</small></span><MapPin size={15} />
              </button>
              {showDirections && <a className="trip-map-row-directions" href={googleDirectionsFor(place)} target="_blank" rel="noopener noreferrer" aria-label={`Get Google Maps driving directions to ${place.name}`} title={`Directions to ${place.name}`}><Navigation size={16} /></a>}
            </div>
          ))}</div>
          {selected && <div className="trip-map-selected"><p>SELECTED PLACE · {String(activeIndex + 1).padStart(2, "0")}</p><h5>{selected.place.name}</h5><span>{selected.place.location}</span><small>{selected.place.shortDescription}</small><div className="map-preview-actions"><button type="button" disabled={selected.place.id<0} onClick={()=>{toggleSavedPlace(selected.place.id);setActionStatus("Saved places updated.");}}>Save place</button><button type="button" disabled={selected.place.id<0} onClick={()=>{try{const raw:unknown=JSON.parse(localStorage.getItem('ceylon-trail-plan')??'[]');const ids=Array.isArray(raw)?raw.filter((id):id is number=>Number.isInteger(id)):[];savePlannerRoute([...new Set([...ids,selected.place.id])]);setActionStatus('Added to your device route.');}catch{setActionStatus('Could not save on this device. Check browser storage.');}}}>Add to route</button>{selected.place.id>0&&<Link to={`/destinations/${selected.place.id}`}>View destination</Link>}</div><small role="status">{actionStatus}</small>{showDirections && <a className="trip-map-directions" href={googleDirectionsFor(selected.place)} target="_blank" rel="noopener noreferrer"><Navigation size={16} /> Get Google directions <ExternalLink size={13} /></a>}</div>}
          <p className="trip-map-note">Drag to explore the street map. Choose any marker or destination to see its details.</p>
        </div>
      </div>
    </section>
  );
}
