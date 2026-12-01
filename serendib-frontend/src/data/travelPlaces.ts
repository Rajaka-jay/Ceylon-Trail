import type { Destination } from "../api/destinations";

export type Place = Destination & { tags: string[]; duration: string; bestFor: string; region: string };
export let places: Place[] = [];
export function setPlaces(data: Place[]) {
  places = data.map(p => ({ ...p, tags: p.tags ?? [], duration: p.duration ?? "Half day", bestFor: p.bestFor ?? "Exploring", region: p.region ?? p.location }));
}
