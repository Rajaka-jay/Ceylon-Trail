import { useEffect,useState } from 'react';
import { USER_SESSION_EVENT } from '../api/userAuth';
import { savedIds,savedNotice,SAVED_EVENT,syncSavedPlaces } from '../api/savedPlaces';
export function useSavedPlaces(){const [ids,setIds]=useState(savedIds),[notice,setNotice]=useState(savedNotice);
 useEffect(()=>{const update=()=>{setIds(savedIds());setNotice(savedNotice());};const sync=()=>{update();void syncSavedPlaces();};window.addEventListener(SAVED_EVENT,update);window.addEventListener(USER_SESSION_EVENT,sync);window.addEventListener('storage',sync);window.addEventListener('online',sync);window.addEventListener('focus',sync);void syncSavedPlaces();return()=>{window.removeEventListener(SAVED_EVENT,update);window.removeEventListener(USER_SESSION_EVENT,sync);window.removeEventListener('storage',sync);window.removeEventListener('online',sync);window.removeEventListener('focus',sync);};},[]);return {ids,notice,retry:syncSavedPlaces};}
