import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_URL } from '../api/config';
import { logoutAdmin } from '../api/auth';
import { adminHeaders } from '../api/admin';
import { getCategories, getDestinations, type Category, type Destination } from '../api/destinations';

type Row = Record<string, unknown>;
type Field = {name:string;label:string;type?:'number'|'image'|'long'|'array'|'sections'|'tags'|'category'|'destination'};
const collections=['destinations','categories','guides','experiences','journeys','settings','activity'];
const fields:Record<string,Field[]>={
 destinations:[{name:'name',label:'Name'},{name:'slug',label:'URL slug'},{name:'location',label:'Location'},{name:'categoryId',label:'Category',type:'category'},{name:'shortDescription',label:'Short description',type:'long'},{name:'imageUrl',label:'Photograph URL',type:'image'},{name:'seoDescription',label:'Search description',type:'long'},{name:'region',label:'Region'},{name:'duration',label:'Suggested visit duration'},{name:'bestFor',label:'Best for'},{name:'tags',label:'Interests (comma separated)',type:'tags'},{name:'latitude',label:'Latitude',type:'number'},{name:'longitude',label:'Longitude',type:'number'},{name:'sections',label:'Detail sections (JSON array of heading and content)',type:'sections'}],
 categories:[{name:'name',label:'Name'},{name:'slug',label:'URL slug'},{name:'description',label:'Description',type:'long'},{name:'imageUrl',label:'Photograph URL',type:'image'},{name:'tag',label:'Interest tag'}],
 guides:[{name:'title',label:'Title'},{name:'slug',label:'URL slug'},{name:'category',label:'Category'},{name:'readTime',label:'Reading time'},{name:'excerpt',label:'Summary',type:'long'},{name:'image',label:'Photograph URL',type:'image'},{name:'content',label:'Article paragraphs (one paragraph per line)',type:'array'}],
 experiences:[{name:'title',label:'Title'},{name:'category',label:'Category'},{name:'destinationId',label:'Destination',type:'destination'},{name:'location',label:'Location'},{name:'duration',label:'Duration'},{name:'description',label:'Description',type:'long'},{name:'image',label:'Photograph URL',type:'image'}],
 journeys:[{name:'title',label:'Title'},{name:'days',label:'Duration (for example 7 days)'},{name:'route',label:'Route stops',type:'long'},{name:'image',label:'Photograph URL',type:'image'},{name:'tag',label:'Travel theme'}],
};
const templates:Record<string,Row>={destinations:{name:'',slug:'',location:'',categoryId:0,shortDescription:'',imageUrl:'',seoDescription:'',region:'Sri Lanka',duration:'Half day',bestFor:'Exploring',tags:[],latitude:null,longitude:null,sections:[]},categories:{name:'',slug:'',description:'',imageUrl:'',tag:''},guides:{title:'',slug:'',category:'Field notes',readTime:'5 min read',excerpt:'',image:'',content:[]},experiences:{title:'',category:'',destinationId:0,location:'',duration:'Half day',description:'',image:''},journeys:{title:'',days:'7 days',route:'',image:'',tag:''},settings:{key:'new-page',title:'',description:''}};
const title=(s:string)=>s.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
async function request(path:string,method='GET',body?:Row){
 let response:Response;try{response=await fetch(`${API_URL}/admin/content/${path}`,{method,headers:adminHeaders(),cache:'no-store',signal:AbortSignal.timeout(20000),body:body?JSON.stringify(body):undefined});}catch{throw Error('The content service could not be reached. Your form is retained. Check the connection and retry.');}
 if(response.status===401){logoutAdmin();throw Error('Your admin session expired. Sign in again in another tab, then retry this form.');}
 const result=await response.json().catch(()=>null);if(!response.ok||!result?.success)throw Error(result?.message||`Content request failed (${response.status}). Retry without closing your form.`);return result.data;
}
export default function AdminContent({fixedKind}:{fixedKind?:string}){
 const {kind:param}=useParams();const kind=fixedKind??param??'destinations';
 return <ContentEditor key={kind} kind={kind} />;
}
function ContentEditor({kind}:{kind:string}){
 const [rows,setRows]=useState<Row[]>([]),[form,setForm]=useState<Row>(templates[kind]??{}),[editing,setEditing]=useState<Row|null>(null),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [categories,setCategories]=useState<Category[]>([]),[destinations,setDestinations]=useState<Destination[]>([]),[loaded,setLoaded]=useState(false);
 async function load(){setError('');setLoaded(false);try{const [data,c,d]=await Promise.all([request(kind),getCategories(),getDestinations()]);setRows(data);setCategories(c);setDestinations(d);}catch(e){setError(e instanceof Error?e.message:'Could not load records');}finally{setLoaded(true);}}
 useEffect(()=>{let active=true;Promise.all([request(kind),getCategories(),getDestinations()]).then(([data,c,d])=>{if(active){setRows(data);setCategories(c);setDestinations(d);}}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Could not load records');}).finally(()=>{if(active)setLoaded(true);});return()=>{active=false;};},[kind]);
 function edit(row:Row){setEditing(row);setForm({...row});setError('');setMessage('');document.getElementById('content-editor')?.scrollIntoView({behavior:'smooth'});}
 function update(name:string,value:unknown){setForm((f:Row)=>({...f,[name]:value}));}
 async function submit(event:FormEvent){event.preventDefault();setBusy(true);setError('');setMessage('');try{
  const body={...form};for(const field of fields[kind]??[]){if(field.type==='sections'&&typeof body[field.name]==='string'){try{body[field.name]=JSON.parse(String(body[field.name]));}catch{throw Error('Detail sections must be a valid JSON array. Correct the sections field and save again.');}}if(field.type==='array'&&Array.isArray(body[field.name]))body[field.name]=(body[field.name] as unknown[]).filter(v=>typeof v==='string'&&v.trim());}
  const saved=await request(kind+(editing?'/'+encodeURIComponent(String(editing.id)):''),editing?'PUT':'POST',body);
  window.dispatchEvent(new Event('ceylon-content-updated'));setMessage('Saved. Your change is published in the public guide.');setEditing(saved);setForm(saved);await load();
 }catch(e){setError(e instanceof Error?e.message:'Could not save record');}finally{setBusy(false);}}
 async function remove(row:Row){if(!window.confirm(`Delete ${row.name||row.title||row.id}? This removes it from the public guide.`))return;setBusy(true);setError('');try{await request(`${kind}/${encodeURIComponent(String(row.id))}`,'DELETE');window.dispatchEvent(new Event('ceylon-content-updated'));setMessage('Deleted from the public guide.');setEditing(null);setForm({...templates[kind]});await load();}catch(e){setError(e instanceof Error?e.message:'Could not delete record');}finally{setBusy(false);}}
 if(!collections.includes(kind))return <main className="admin-page"><Link to="/admin/dashboard">Return to dashboard</Link><h1>Unknown collection</h1></main>;
 const descriptors=kind==='settings'?Object.keys(form).filter(k=>!['id','key','revision','updatedAt','createdAt'].includes(k)).map(name=>({name,label:title(name),type:name.toLowerCase().includes('image')&&!name.toLowerCase().includes('alt')?'image':'long'} as Field)):fields[kind]??[];
 const shown=rows.filter(r=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase()));
 return <main className="admin-page cms-admin">
  <header className="admin-page-header"><Link to="/admin/dashboard">Dashboard</Link><h1>{title(kind)}</h1><p>Saved changes publish directly to the island guide.</p><Link to="/" target="_blank" rel="noreferrer">View public guide</Link></header>
  <nav className="cms-tabs" aria-label="Content management">{collections.map(c=><Link key={c} className={c===kind?'is-active':''} to={c==='destinations'?'/admin/destinations':`/admin/content/${c}`}>{title(c)}</Link>)}</nav>
  {error&&<p className="admin-message admin-message-error" role="alert">{error}</p>}{message&&<p className="admin-message admin-message-success" role="status">{message}</p>}
  <section className="admin-list-section"><div className="cms-list-heading"><h2>{rows.length} {kind==='activity'?'recent changes':'records'}</h2><button onClick={()=>void load()} disabled={busy}>Refresh</button></div><label>Search records<input value={query} onChange={e=>setQuery(e.target.value)} /></label>
   {!loaded?<p>Loading records…</p>:<div className="cms-records">{shown.map(row=><article key={String(row.id)}>{Boolean(row.imageUrl||row.image)&&<img src={String(row.imageUrl||row.image)} alt="" loading="lazy" />}<div><h3>{String(row.name||row.title||row.key||`${row.action} · ${row.kind}`)}</h3><p>{String(row.location||row.excerpt||row.description||row.actor||row.route||'')}</p>{kind==='activity'&&<small>{new Date(String(row.createdAt)).toLocaleString()} · Record {String(row.recordId)}</small>}</div>{kind!=='activity'&&<div className="cms-record-actions"><button onClick={()=>edit(row)} disabled={busy}>Edit</button>{!(kind==='settings'&&['home','about'].includes(String(row.id)))&&<button onClick={()=>void remove(row)} disabled={busy}>Delete</button>}</div>}</article>)}{shown.length===0&&<p>No matching records.</p>}</div>}
  </section>
  {kind!=='activity'&&<section className="admin-form-section" id="content-editor"><div className="cms-list-heading"><h2>{editing?'Edit record':'Create record'}</h2><button onClick={()=>{setEditing(null);setForm({...templates[kind]});setError('');}} disabled={busy}>New record</button></div>
   <form className="destination-form" onSubmit={submit} aria-busy={busy}><fieldset className="cms-edit-fields" disabled={busy}>
    {kind==='settings'&&!editing&&<label>Page key<input required value={String(form.key??'')} onChange={e=>update('key',e.target.value)} pattern="[a-z0-9-]+" /></label>}
    {descriptors.map(field=>{const value=form[field.name];const optional=['seoDescription','latitude','longitude','tags','sections','heroCredit'].includes(field.name)||field.type==='image'||(kind==='categories'&&['description','tag'].includes(field.name));return <label key={field.name} className={['long','array','sections'].includes(field.type??'')?'form-field-wide':''}>{field.label}
     {field.type==='category'||field.type==='destination'?<select required value={String(value||'')} onChange={e=>update(field.name,Number(e.target.value))}><option value="">Choose {field.type}</option>{(field.type==='category'?categories:destinations).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>:
      field.type==='tags'?<input value={Array.isArray(value)?value.join(', '):String(value??'')} onChange={e=>update(field.name,e.target.value.split(',').map(x=>x.trim()))} onBlur={()=>update(field.name,(Array.isArray(value)?value:[]).filter(Boolean))} />:
      field.type==='array'?<textarea rows={7} required value={Array.isArray(value)?value.join('\n'):String(value??'')} onChange={e=>update(field.name,e.target.value.split('\n'))} />:
      field.type==='sections'?<textarea rows={6} value={typeof value==='string'?value:JSON.stringify(value??[],null,2)} onChange={e=>update(field.name,e.target.value)} />:
      field.type==='long'?<textarea rows={3} required={!optional} maxLength={20000} value={String(value??'')} onChange={e=>update(field.name,e.target.value)} />:
      <input type={field.type==='number'?'number':field.type==='image'?'url':'text'} step={field.type==='number'?'any':undefined} required={!optional} value={String(value??'')} onChange={e=>update(field.name,field.type==='number'?(e.target.value===''?null:Number(e.target.value)):e.target.value)} />}
     {field.type==='image'&&Boolean(value)&&<img className="cms-image-preview" src={String(value)} alt="Photograph preview" />}
    </label>;})}
    {kind==='settings'&&<p className="form-field-wide">Home controls the homepage hero and planner banner. About controls the introduction and story. Image credits should be preserved when keeping the same photograph.</p>}
    <button type="submit" className="primary-button" disabled={busy}>{busy?'Saving…':editing?'Save and publish changes':'Create and publish'}</button>
   </fieldset></form>
  </section>}
 </main>;
}
