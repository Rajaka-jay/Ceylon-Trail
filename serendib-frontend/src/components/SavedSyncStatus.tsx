import { useSavedPlaces } from '../hooks/useSavedPlaces';
export default function SavedSyncStatus(){const {notice,retry}=useSavedPlaces();return notice?<aside className="travel-sync-status" role="status"><span>{notice}</span><button onClick={()=>void retry()}>Retry sync</button></aside>:null;}
