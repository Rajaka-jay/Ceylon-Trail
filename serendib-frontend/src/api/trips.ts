import type { StartPoint } from '../domain/plannerInputs';
import { API_URL } from './config';
import { getUserSession,logoutUser } from './userAuth';
export type TripPreference={pace:'relaxed'|'balanced'|'fast-paced';budgetLevel:'backpacker'|'mid-range'|'comfort';currency:string;travelerCount:number;interests:string[];arrivalAirport:'CMB';departureAirport:'CMB';notes:string};
export type TripItem={id:string;destinationId:number|null;title:string;kind:'activity'|'transport'|'rest'|'meal'|'custom';startMinute:number;durationMinutes:number;latitude:number|null;longitude:number|null;locked:boolean;notes:string;dataStatus:'estimated'|'user-entered';sortOrder:number};
export type TripDay={id:string;dayNumber:number;date:string|null;title:string;notes:string;items:TripItem[]};
export type TripConflict={code:string;dayId:string;itemId?:string;message:string;resolution:string;severity:'error'|'warning'};
export type Trip={id:string;name:string;startDate:string|null;durationDays:number;status:string;revision:number;updatedAt:string;preference:TripPreference;itinerary:{id:string;days:TripDay[];status:string};conflicts:TripConflict[]};
export type TripSummary=Pick<Trip,'id'|'name'|'startDate'|'durationDays'|'status'|'revision'|'updatedAt'>;
export type CreateTrip={startPoint?:StartPoint;clientId?:string;days?:TripDay[];name:string;startDate:string|null;durationDays:number;preference:TripPreference;destinationIds:number[]};
export class TravelApiError extends Error{status:number;constructor(message:string,status:number){super(message);this.status=status;}}
export async function travelerRequest<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const session=getUserSession();if(!session)throw new TravelApiError('Sign in to synchronize your travel plans.',401);
 let response:Response;
 try{response=await fetch(`${API_URL}${path}`,{method,headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.token}`},cache:'no-store',signal:AbortSignal.timeout(20000),body:body===undefined?undefined:JSON.stringify(body)});}catch{throw new TravelApiError('Connection interrupted. Your unsaved edits remain on this device; retry when connected.',0);}
 if(response.status===401)logoutUser();
 const data=await response.json().catch(()=>null) as {success?:boolean;data?:T;message?:string}|null;
 if(!response.ok||!data?.success)throw new TravelApiError(data?.message??'Could not complete this request. Please retry.',response.status);
 return data.data as T;
}
export const listTrips=()=>travelerRequest<TripSummary[]>('/trips');
export const getTrip=(id:string)=>travelerRequest<Trip>('/trips/'+encodeURIComponent(id));
export const createTrip=(input:CreateTrip)=>travelerRequest<Trip>('/trips','POST',input);
function cleanDays(days:TripDay[]){return days.map(d=>({id:d.id,dayNumber:d.dayNumber,date:d.date,title:d.title,notes:d.notes,items:d.items.map(i=>({id:i.id,destinationId:i.destinationId,title:i.title,kind:i.kind,startMinute:i.startMinute,durationMinutes:i.durationMinutes,latitude:i.latitude,longitude:i.longitude,locked:i.locked,notes:i.notes,dataStatus:i.dataStatus,sortOrder:i.sortOrder}))}));}
export const saveTrip=(trip:Trip)=>travelerRequest<Trip>('/trips/'+trip.id,'PUT',{revision:trip.revision,name:trip.name,startDate:trip.startDate,preference:trip.preference,days:cleanDays(trip.itinerary.days)});
export const lockTripItem=(trip:Trip,itemId:string,locked:boolean)=>travelerRequest<Trip>(`/trips/${trip.id}/items/${itemId}/lock`,'PATCH',{revision:trip.revision,locked});
export const archiveTrip=(trip:TripSummary)=>travelerRequest(`/trips/${trip.id}`,'DELETE',{revision:trip.revision});
