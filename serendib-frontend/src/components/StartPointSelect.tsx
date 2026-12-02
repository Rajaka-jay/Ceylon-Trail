import { useId } from 'react';
import type { Place } from '../data/travelPlaces';
import { startOptions } from '../domain/plannerInputs';
export default function StartPointSelect({value,onChange,places,error=false}:{value:string;onChange:(value:string)=>void;places:Place[];error?:boolean}) {
 const id=useId();
 return <div><label htmlFor={id}>Where are you starting from?<select id={id} value={value} onChange={e=>onChange(e.target.value)} required aria-invalid={error} aria-describedby={error?id+'-error':undefined}>
 <option value="">Choose a starting location</option>{startOptions(places).map(p=><option key={p.name} value={p.name}>{p.name}</option>)}
 </select></label>{error&&<p className="planner-field-error" id={id+'-error'} role="alert">Choose a starting location before planning your trip.</p>}</div>;
}
