const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),express=require('express');
function compile(file,deps){const module={exports:{}};vm.runInNewContext(ts.transpile(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}),{module,exports:module.exports,require:name=>deps[name]??require(name),console});return module.exports;}
function database(){const state={categories:[],destinations:[],records:[],changes:[]};let seq=200;
 const model=(key)=>({
  findMany:async({where}={})=>state[key].filter(r=>!where||Object.entries(where).every(([k,v])=>r[k]===v)),
  findUnique:async({where})=>state[key].find(r=>Object.entries(where.kind_key??where).every(([k,v])=>r[k]===v))??null,
  count:async({where})=>state[key].filter(r=>Object.entries(where).every(([k,v])=>r[k]===v)).length,
  create:async({data})=>{const row={id:data.id??++seq,revision:1,...data};if(data.sections)row.sections=data.sections.create;state[key].push(row);return row;},
  update:async({where,data})=>{const row=await model(key).findUnique({where});if(!row)throw Error('missing');const next={...data};if(data.revision?.increment)next.revision=row.revision+data.revision.increment;if(data.sections)next.sections=data.sections.create;Object.assign(row,next);return row;},
  delete:async({where})=>{const row=await model(key).findUnique({where});if(!row)throw Error('missing');state[key]=state[key].filter(r=>r!==row);return row;}
 });const db={category:model('categories'),destination:model('destinations'),siteRecord:model('records'),adminChange:model('changes')};db.$transaction=async work=>typeof work==='function'?work(db):Promise.all(work);return {db,state};}
test('shared content CRUD, admin restrictions, references, revisions and activity',async()=>{
 const {db,state}=database();const validation=compile('src/validation.ts',{});
 const {default:router}=compile('src/content.ts',{'./db.js':{prisma:db},'./auth.js':{requireAdmin:(req,res,next)=>{if(req.headers.authorization!=='Bearer local-admin')return res.status(401).json({success:false,message:'Authentication required'});req.admin={email:'test@example.invalid'};next();}},'./validation.js':validation});
 const app=express();app.use(express.json());app.use('/api',router);const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const base=`http://127.0.0.1:${server.address().port}/api`;
 async function call(path,method='GET',body,auth=true){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer local-admin'}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,...await r.json()};}
 try{
  assert.equal((await call('/admin/content/destinations','GET',undefined,false)).status,401);
  assert.equal((await call('/admin/content/guides','POST',{title:'bad'},false)).status,401);
  const cat=await call('/admin/content/categories','POST',{name:'Nature',slug:'nature',description:'Nature trips',imageUrl:'https://example.invalid/nature.jpg',tag:'nature'});assert.equal(cat.status,201);
  const place={name:'Test mountain',slug:'test-mountain',location:'Hill country',categoryId:cat.data.id,shortDescription:'A beautiful mountain with views across the hill country.',imageUrl:'https://example.invalid/photo.jpg',tags:['nature'],duration:'Half day',bestFor:'Hiking',region:'Hill Country',latitude:7,longitude:80,sections:[{heading:'Visiting',content:'Walk along the marked trail.',sortOrder:0}]};
  assert.equal((await call('/admin/content/destinations','POST',{...place,categoryId:999})).status,400);
  const created=await call('/admin/content/destinations','POST',place);assert.equal(created.status,201);
  const snapshot=await call('/content','GET',undefined,false);assert.equal(snapshot.data.destinations[0].name,place.name);assert.equal(snapshot.data.categories.length,1);
  const nullable=await call('/admin/content/destinations/'+created.data.id,'PUT',{...place,seoDescription:null,imageUrl:null});assert.equal(nullable.status,200,JSON.stringify(nullable));assert.equal(nullable.data.seoDescription,'');assert.equal(nullable.data.imageUrl,'');
  const nullableCategory=await call('/admin/content/categories/'+cat.data.id,'PUT',{name:'Nature',slug:'nature',description:null,imageUrl:null,tag:null});assert.equal(nullableCategory.status,200,JSON.stringify(nullableCategory));
  const changed=await call('/admin/content/destinations/'+created.data.id,'PUT',{...place,name:'Edited mountain'});assert.equal(changed.status,200);assert.equal((await call('/content')).data.destinations[0].name,'Edited mountain');
  assert.equal((await call('/admin/content/categories/'+cat.data.id,'DELETE')).status,409);
  const guide=await call('/admin/content/guides','POST',{title:'Walking guide',slug:'walking-guide',category:'Nature',readTime:'5 min',excerpt:'A mountain guide',image:'https://example.invalid/image.jpg',content:['Follow the marked path.']});assert.equal(guide.status,201,JSON.stringify(guide));
  const {id,revision,...guideFields}=guide.data;
  assert.equal((await call('/admin/content/guides/'+id,'PUT',{...guideFields,revision,title:'Updated guide'})).status,200);
  assert.equal((await call('/admin/content/guides/'+id,'PUT',{...guideFields,revision,title:'Stale update'})).status,400);
  assert.equal((await call('/admin/content/guides/'+id,'DELETE')).status,200);
  for(const [kind,fields] of [
   ['experiences',{title:'Local walk',category:'Nature',destinationId:created.data.id,location:'Hill country',duration:'2 hours',description:'A guided walk in the hills.',image:''}],
   ['journeys',{title:'A hill escape',days:'3 days',route:'Colombo · Kandy',image:'',tag:'Nature'}],
   ['settings',{key:'test-page',title:'A test page',description:'Testing site settings'}]
  ]){const made=await call('/admin/content/'+kind,'POST',fields);assert.equal(made.status,201,JSON.stringify(made));const edited=await call('/admin/content/'+kind+'/'+made.data.id,'PUT',{...made.data,title:'Updated record'});assert.equal(edited.status,200,JSON.stringify(edited));assert.ok((await call('/content','GET',undefined,false)).data[kind].some(r=>String(r.id)===String(made.data.id)&&r.title==='Updated record'));assert.equal((await call('/admin/content/'+kind+'/'+made.data.id,'DELETE')).status,200);}

  assert.equal((await call('/admin/content/destinations/'+created.data.id,'DELETE')).status,200);
  assert.equal((await call('/admin/content/categories/'+cat.data.id,'DELETE')).status,200);
  assert.equal((await call('/content')).data.destinations.length,0);
  assert.ok(state.changes.some(r=>r.action==='create')&&state.changes.some(r=>r.action==='update')&&state.changes.some(r=>r.action==='delete'));
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
