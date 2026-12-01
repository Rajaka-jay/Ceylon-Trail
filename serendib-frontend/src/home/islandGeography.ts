import island from './island-data.json';
import { storedCoordinates } from '../domain/geography';
import type { Place } from '../data/travelPlaces';

export type Point = { longitude: number; latitude: number };
export const { coast, provinces, districts, dem } = island;
export type MapMarker = { place: Place; coordinates: Point };

export function markerFor(place: Place) {
  const coordinates = storedCoordinates(place);
  if (!coordinates) return [];
  const [west, south, east, north] = dem.bounds;
  return coordinates.longitude >= west && coordinates.longitude <= east &&
    coordinates.latitude >= south && coordinates.latitude <= north ? [{ place, coordinates }] : [];
}

export function inRing({ longitude, latitude }: Point, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if ((y1 > latitude) !== (y2 > latitude) && longitude < (x2 - x1) * (latitude - y1) / (y2 - y1) + x1) {
      inside = !inside;
    }
  }
  return inside;
}

export function flatPosition({ longitude, latitude }: Point) {
  return [(longitude - 79.45) * 88 + 30, (9.95 - latitude) * 89 + 12];
}

export function ringPath(ring: number[][]) {
  return 'M' + ring.map(([longitude, latitude]) => flatPosition({ longitude, latitude }).map(value => value.toFixed(1)).join(',')).join(' ') + 'Z';
}

export function elevation({ longitude, latitude }: Point) {
  const [west, south, east, north] = dem.bounds;
  const col = Math.max(0, Math.min(dem.width - 1, (longitude - west) / (east - west) * (dem.width - 1)));
  const row = Math.max(0, Math.min(dem.height - 1, (north - latitude) / (north - south) * (dem.height - 1)));
  const x = Math.floor(col), y = Math.floor(row);
  const x1 = Math.min(x + 1, dem.width - 1), y1 = Math.min(y + 1, dem.height - 1);
  const top = dem.meters[y * dem.width + x] * (1 - col + x) + dem.meters[y * dem.width + x1] * (col - x);
  const bottom = dem.meters[y1 * dem.width + x] * (1 - col + x) + dem.meters[y1 * dem.width + x1] * (col - x);
  return top * (1 - row + y) + bottom * (row - y);
}

export function terrainPosition(point: Point): [number, number, number] {
  return [(point.longitude - 80.73) * 1.52, .042 + elevation(point) / 3000, (7.88 - point.latitude) * 1.54];
}

export function pointLabel(point: Point) {
  return `${point.latitude.toFixed(2)}° N · ${point.longitude.toFixed(2)}° E`;
}
