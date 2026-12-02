import type { Place } from '../data/travelPlaces';
import { storedCoordinates } from './geography';
export type StartPoint = { name: string; destinationId: number | null; latitude: number | null; longitude: number | null };
export function durationValidation(value: string): { days: number | null; error: string } {
  if (!value.trim()) return { days: null, error: 'Enter the number of days.' };
  if (!/^\d+$/.test(value.trim()) || Number(value) < 1) return { days: null, error: 'Use a positive whole number of days.' };
  if (!Number.isSafeInteger(Number(value)) || Number(value) > 30) return { days: null, error: 'Choose between 1 and 30 days.' };
  return { days: Number(value), error: '' };
}
// Colombo reuses the Travel Desk city coordinates. Unlocated origins are never assigned guessed coordinates.
const cityStarts: StartPoint[] = [
  { name: 'Colombo', destinationId: null, latitude: 6.9271, longitude: 79.8612 },
  { name: 'Jaffna', destinationId: null, latitude: null, longitude: null },
  { name: 'Negombo', destinationId: null, latitude: null, longitude: null },
];
export function startOptions(places: Place[]): StartPoint[] {
  const published = places.map(p => ({ name: p.name, destinationId: p.id, latitude: p.latitude ?? null, longitude: p.longitude ?? null }));
  return [...published, ...cityStarts.filter(city => !published.some(p => p.name.toLowerCase() === city.name.toLowerCase()))].sort((a,b) => a.name.localeCompare(b.name));
}
export function startPlace(start: StartPoint, places: Place[]): Place {
  const published = places.find(p => p.id === start.destinationId);
  if (published) return published;
  return { id: -1, name: start.name, slug: 'trip-origin', location: start.name + ', Sri Lanka', latitude: start.latitude, longitude: start.longitude,
    shortDescription: 'Your selected starting location. City-level planning point; confirm your exact pickup.', imageUrl: null, seoDescription: null,
    categoryId: 0, category: { id: 0, name: 'Starting point', slug: 'starting-point' }, tags: [], duration: 'Start here', bestFor: 'Trip origin', region: 'Sri Lanka' };
}
function distance(a: Place, b: Place) {
  const aa = storedCoordinates(a), bb = storedCoordinates(b);
  if (!aa || !bb) return Infinity;
  const rad = Math.PI / 180, lat = (bb.latitude-aa.latitude)*rad, lon = (bb.longitude-aa.longitude)*rad;
  const h = Math.sin(lat/2)**2 + Math.cos(aa.latitude*rad)*Math.cos(bb.latitude*rad)*Math.sin(lon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));
}
export function routeFromStart(start: StartPoint, candidates: Place[], all: Place[]): Place[] {
  const origin = startPlace(start, all), route = [origin];
  const pool = [...new Map(candidates.filter(p => p.id !== origin.id && p.name.toLowerCase() !== origin.name.toLowerCase()).map(p => [p.id,p])).values()];
  while (pool.length) { const previous=route[route.length-1]; pool.sort((a,b)=>distance(previous,a)-distance(previous,b)); route.push(pool.shift()!); }
  return route;
}
export function startFromName(name: string, places: Place[]) { return startOptions(places).find(p => p.name === name) ?? null; }
