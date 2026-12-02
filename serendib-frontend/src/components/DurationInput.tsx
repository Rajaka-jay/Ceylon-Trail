import { useId, useState } from 'react';
import { durationValidation } from '../domain/plannerInputs';
export default function DurationInput({value,onChange,label='Duration',submitted=false}:{value:string;onChange:(value:string)=>void;label?:string;submitted?:boolean}) {
 const id=useId(),[touched,setTouched]=useState(false),error=durationValidation(value).error;
 return <div><label htmlFor={id}>{label}<input id={id} type="text" inputMode="numeric" autoComplete="off" value={value}
  onChange={e=>onChange(e.target.value)} onBlur={()=>setTouched(true)} aria-invalid={Boolean(error&&(touched||submitted))}
  aria-describedby={error&&(touched||submitted)?id+'-error':undefined}/></label>
  {error&&(touched||submitted)&&<p id={id+'-error'} className="planner-field-error" role="alert">{error}</p>}</div>;
}
