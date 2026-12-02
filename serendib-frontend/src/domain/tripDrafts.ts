import { routeFromStart } from './plannerInputs';
import type { CreateTrip, Trip, TripDay } from '../api/trips';
import { getUserSession } from '../api/userAuth';
import { places } from '../data/travelPlaces';
export function draftOwner(){return getUserSession()?.user.id.toString()??'guest';}
const key=()=>`ceylon-trip-drafts-${draftOwner()}`;
export function deviceTrips(owner=draftOwner()):Trip[]{try{return JSON.parse(localStorage.getItem(`ceylon-trip-drafts-${owner}`)??'[]');}catch{return [];}}
export function writeDeviceTrip(trip:Trip){const trips=deviceTrips().filter(t=>t.id!==trip.id);trips.unshift(trip);localStorage.setItem(key(),JSON.stringify(trips));window.dispatchEvent(new Event('ceylon-trips-changed'));}
export function removeDeviceTrip(id:string){localStorage.setItem(key(),JSON.stringify(deviceTrips().filter(t=>t.id!==id)));window.dispatchEvent(new Event('ceylon-trips-changed'));}
export function dateAfter(start:string|null,n:number){if(!start)return null;const d=new Date(start+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function createDeviceTrip(input:CreateTrip):Trip{
 const chosen=input.destinationIds.map(id=>places.find(p=>p.id===id)).filter((p):p is (typeof places)[number]=>Boolean(p));
 const selected=input.startPoint?routeFromStart(input.startPoint,chosen,places):chosen;
 const days:TripDay[]=Array.from({length:input.durationDays},(_,n)=>{const place=selected[n%Math.max(1,selected.length)];return {id:crypto.randomUUID(),dayNumber:n+1,date:dateAfter(input.startDate,n),title:place?.name??'A day at your pace',notes:'Device-only outline. Travel times and opening hours have not been checked.',items:place?[{id:crypto.randomUUID(),destinationId:place.id>0?place.id:null,title:'Explore '+place.name,kind:'activity',startMinute:600,durationMinutes:120,latitude:place.latitude??null,longitude:place.longitude??null,locked:false,notes:'Add transport and rest buffers before traveling.',dataStatus:'estimated',sortOrder:0}]:[]};});
 return {id:'local-'+crypto.randomUUID(),name:input.name,startDate:input.startDate,durationDays:input.durationDays,status:'device-only',revision:0,updatedAt:new Date().toISOString(),preference:input.preference,itinerary:{id:crypto.randomUUID(),status:'estimated',days},conflicts:[]};
}
export function exportTrip(trip:Trip){const url=URL.createObjectURL(new Blob([JSON.stringify(trip,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ceylon-trail-trip.json';a.click();URL.revokeObjectURL(url);}
export function conflictsIn(days:TripDay[]){return days.flatMap(day=>{let end=0;return [...day.items].sort((a,b)=>a.startMinute-b.startMinute).flatMap(item=>{const problem=item.startMinute<end?'This item overlaps another activity. Move it after the previous item.':item.startMinute+item.durationMinutes>1440?'This item ends after midnight. Move it earlier or shorten it.':null;end=Math.max(end,item.startMinute+item.durationMinutes);return problem?[{dayId:day.id,itemId:item.id,message:problem}]:[];});});}

export function importGuestDrafts(){if(!getUserSession())return;const incoming=deviceTrips("guest");const all=new Map([...incoming,...deviceTrips()].map(t=>[t.id,t]));localStorage.setItem(key(),JSON.stringify([...all.values()]));localStorage.removeItem("ceylon-trip-drafts-guest");window.dispatchEvent(new Event("ceylon-trips-changed"));}
