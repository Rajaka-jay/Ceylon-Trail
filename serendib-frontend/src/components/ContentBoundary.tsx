import { useEffect, useState, type ReactNode } from 'react';
import { API_URL } from '../api/config';
import { setPlaces } from '../data/travelPlaces';
import { setGuides } from '../data/guides';
import { setSiteContent } from '../data/siteContent';
let fingerprint='';
export default function ContentBoundary({children}:{children:(version:number)=>ReactNode}) {
 const [ready,setReady]=useState(false),[error,setError]=useState(''),[version,setVersion]=useState(0);
 useEffect(()=>{
  let active=true,busy=false;
  async function refresh(){
   if(busy)return;busy=true;
   try{
    const response=await fetch(`${API_URL}/content`,{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('Could not load the island guide.');
    const {data,success}=await response.json();if(!success||!Array.isArray(data.destinations)||!Array.isArray(data.categories))throw Error('Incomplete guide response');
    if(!active)return;
    const next=JSON.stringify(data);
    if(next!==fingerprint){setPlaces(data.destinations);setGuides(data.guides);setSiteContent(data);fingerprint=next;setVersion(v=>v+1);}
    setReady(true);setError('');
   }catch{if(active)setError('The island guide could not be loaded. Check your connection and retry.');}
   finally{busy=false;}
  }
  void refresh();
  const tick=()=>{if(document.visibilityState==='visible')void refresh();};
  const timer=window.setInterval(tick,30000);
  window.addEventListener('focus',tick);window.addEventListener('hashchange',tick);window.addEventListener('ceylon-content-updated',tick);window.addEventListener('ceylon-content-retry',tick);
  return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',tick);window.removeEventListener('hashchange',tick);window.removeEventListener('ceylon-content-updated',tick);window.removeEventListener('ceylon-content-retry',tick);};
 },[]);
 if(!ready&&!window.location.hash.startsWith('#/admin'))return <main className="content-loading" aria-live="polite"><h1>Ceylon Trail</h1><p>{error||'Loading the island guide…'}</p>{error&&<button onClick={()=>window.dispatchEvent(new Event('ceylon-content-retry'))}>Retry</button>}</main>;
 return <>{ready&&error&&<div className="content-connection-note" role="status">Connection interrupted. Showing the last loaded guide.</div>}{children(version)}</>;
}
