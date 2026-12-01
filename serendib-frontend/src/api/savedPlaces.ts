import { getUserSession } from './userAuth';
import { travelerRequest } from './trips';
export const SAVED_EVENT='ceylon-saved-change';
const GUEST_KEY='serendib-favorites';
function accountKey(){const user=getUserSession()?.user;return user?'ceylon-saved-account-'+user.id:GUEST_KEY;}
function read(key:string):number[]{try{const value=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(value)?value.filter((id):id is number=>Number.isInteger(id)&&id>0):[];}catch{return [];}}
export function savedIds(){return read(accountKey());}
let notice='';export function savedNotice(){return notice;}
function emit(message=''){notice=message;window.dispatchEvent(new Event(SAVED_EVENT));}
const running=new Map<number,Promise<void>>();
type Pending={id:number;saved:boolean};
function pending(key:string):Pending[]{try{return JSON.parse(localStorage.getItem(key)??'[]');}catch{return [];}}
export function syncSavedPlaces(){const session=getUserSession();if(!session)return Promise.resolve();const uid=session.user.id;if(running.has(uid))return running.get(uid)!;
 const key='ceylon-saved-account-'+uid,queueKey=key+'-pending';
 const work=(async()=>{try{while(pending(queueKey).length){const task=pending(queueKey)[0];if(getUserSession()?.user.id!==uid)return;await travelerRequest(`/me/saved-places/${task.id}`,task.saved?'PUT':'DELETE');const q=pending(queueKey);const index=q.findIndex(t=>t.id===task.id&&t.saved===task.saved);if(index>=0)q.splice(index,1);localStorage.setItem(queueKey,JSON.stringify(q));}
 const ids=await travelerRequest<number[]>('/me/saved-places');if(getUserSession()?.user.id!==uid)return;
 const queue=pending(queueKey);const merged=new Set(ids);for(const task of queue){if(task.saved)merged.add(task.id);else merged.delete(task.id);}
 localStorage.setItem(key,JSON.stringify([...merged]));emit(queue.length?'Changes saved on this device. Some are waiting to sync.':'');
 }catch(e){if(getUserSession()?.user.id===uid)emit(e instanceof Error?e.message:'Saved on this device. Retry synchronization.');}finally{running.delete(uid);}})();running.set(uid,work);return work;
}
export function setSavedPlace(id:number,saved:boolean){const key=accountKey(),ids=new Set(read(key));if(saved)ids.add(id);else ids.delete(id);localStorage.setItem(key,JSON.stringify([...ids]));const session=getUserSession();if(session){const queueKey=key+'-pending';const q=pending(queueKey).filter(t=>t.id!==id);q.push({id,saved});localStorage.setItem(queueKey,JSON.stringify(q));emit('Saved on this device. Synchronizing…');void syncSavedPlaces();}else emit();}
export function toggleSavedPlace(id:number){setSavedPlace(id,!savedIds().includes(id));}
export async function importDeviceSavedPlaces(){const ids=read(GUEST_KEY);await travelerRequest('/me/saved-places/import','POST',{destinationIds:ids});await syncSavedPlaces();}
