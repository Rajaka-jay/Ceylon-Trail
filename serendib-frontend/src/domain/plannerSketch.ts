import type { StartPoint } from './plannerInputs';
import type { CreateTrip } from '../api/trips';
import { getUserSession } from '../api/userAuth';
export type PlannerSketch = {
  startPoint?: StartPoint; version: 1; title: string; days: number;
  pace: 'Relaxed' | 'Balanced' | 'Fast-paced';
  budget: 'Backpacker' | 'Mid-range' | 'Comfort';
  travelers: 'Solo' | 'Couple' | 'Family' | 'Group';
  interests: string[]; destinationIds: number[];
};
export const PLAN_CHANGED = 'ceylon-plan-changed';
const key = () => `ceylon-planner-sketch-${getUserSession()?.user.id ?? 'guest'}`;
export function readPlannerSketch(): PlannerSketch | null {
  try {
    const value = JSON.parse(localStorage.getItem(key()) ?? 'null');
    if (!value || value.version !== 1 || typeof value.title !== 'string' || value.title.length > 120 ||
      !Number.isInteger(value.days) || value.days < 1 || value.days > 30 ||
      !['Relaxed', 'Balanced', 'Fast-paced'].includes(value.pace) ||
      !['Backpacker', 'Mid-range', 'Comfort'].includes(value.budget) ||
      !['Solo', 'Couple', 'Family', 'Group'].includes(value.travelers) ||
      !Array.isArray(value.interests) || value.interests.length > 30 || !value.interests.every((i: unknown) => typeof i === 'string' && i.length <= 80) ||
      !Array.isArray(value.destinationIds) || value.destinationIds.length > 100 || !value.destinationIds.every((id: unknown) => typeof id === 'number' && Number.isSafeInteger(id) && id > 0)) return null;
    const raw=value.startPoint;
    const startPoint:StartPoint|null=raw&&typeof raw.name==='string'&&raw.name.length<=120&&(raw.destinationId===null||(Number.isSafeInteger(raw.destinationId)&&raw.destinationId>0))&&(raw.latitude===null||(Number.isFinite(raw.latitude)&&Math.abs(raw.latitude)<=90))&&(raw.longitude===null||(Number.isFinite(raw.longitude)&&Math.abs(raw.longitude)<=180))?{name:raw.name,destinationId:raw.destinationId,latitude:raw.latitude,longitude:raw.longitude}:null;
    return { ...(startPoint?{startPoint}:{}), version: 1, title: value.title, days: value.days, pace: value.pace, budget: value.budget,
      travelers: value.travelers, interests: [...new Set<string>(value.interests)], destinationIds: [...new Set<number>(value.destinationIds)] };
  } catch { return null; }
}
export function savePlannerSketch(sketch: PlannerSketch) {
  localStorage.setItem(key(), JSON.stringify(sketch));
  localStorage.setItem('ceylon-trail-plan', JSON.stringify(sketch.destinationIds));
  window.dispatchEvent(new Event(PLAN_CHANGED));
}
export function plannerTripInput(validIds: number[]): CreateTrip {
  const sketch = readPlannerSketch();
  let ids: number[] = [];
  if (sketch) ids = sketch.destinationIds;
  else try { const value: unknown = JSON.parse(localStorage.getItem('ceylon-trail-plan') ?? '[]'); if (Array.isArray(value)) ids = value.filter(Number.isSafeInteger); } catch { /* No legacy pins */ }
  return {
    name: sketch && sketch.title.trim().length >= 2 ? sketch.title.trim() : 'My Sri Lanka journey',
    durationDays: sketch?.days ?? 7, startDate: null, ...(sketch?.startPoint?{startPoint:sketch.startPoint}:{}),
    destinationIds: [...new Set(ids)].filter(id => validIds.includes(id)),
    preference: {
      pace: (sketch?.pace.toLowerCase() ?? 'balanced') as CreateTrip['preference']['pace'],
      budgetLevel: (sketch?.budget.toLowerCase() ?? 'mid-range') as CreateTrip['preference']['budgetLevel'],
      currency: 'USD', travelerCount: sketch?.travelers === 'Solo' ? 1 : 2,
      interests: sketch?.interests ?? ['Culture', 'Nature'], arrivalAirport: 'CMB', departureAirport: 'CMB',
      notes: sketch && ['Family', 'Group'].includes(sketch.travelers) ? `Travel party: ${sketch.travelers}. Confirm the exact traveler count before saving.` : '',
    },
  };
}

export function savePlannerRoute(destinationIds: number[]) {
  const sketch = readPlannerSketch();
  if (sketch) savePlannerSketch({ ...sketch, destinationIds });
  else {
    localStorage.setItem('ceylon-trail-plan', JSON.stringify(destinationIds));
    window.dispatchEvent(new Event(PLAN_CHANGED));
  }
}
