import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { prisma } from './db.js';
import { requireAdmin } from './auth.js';
import { destinationSchema } from './validation.js';

const router = Router();
const image = z.string().max(3000).refine(v => !v || /^https?:\/\//i.test(v), 'Use an http or https image URL');
const text = z.string().trim().min(1).max(10000);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120);
const categorySchema = z.object({ name: text.max(120), slug, description: z.string().max(500).default(''), imageUrl: image.default(''), tag: z.string().max(80).default('') });
const extendedDestination = destinationSchema.extend({ tags:z.array(z.string().max(80)).max(30).default([]),duration:z.string().max(120).default('Half day'),bestFor:z.string().max(200).default('Exploring'),region:z.string().max(120).default('Sri Lanka'),latitude:z.number().min(-90).max(90).nullable().default(null),longitude:z.number().min(-180).max(180).nullable().default(null),sections:z.array(z.object({heading:text.max(160),content:text,sortOrder:z.number().int().min(0).default(0)})).max(30).default([]) });
const guideSchema = z.object({title:text.max(200),slug,category:text.max(120),readTime:text.max(80),excerpt:text.max(1000),image,content:z.array(text).min(1).max(100)});
const experienceSchema = z.object({title:text.max(200),category:text.max(120),destinationId:z.number().int().positive(),location:text.max(200),duration:text.max(120),description:text,image});
const journeySchema = z.object({title:text.max(200),days:text.max(80),route:text.max(1000),image,tag:text.max(120)});
const settingSchema=z.record(z.string().max(100),z.string().max(20000));
const schemas: Record<string,z.ZodType>={destinations:extendedDestination,categories:categorySchema,guides:guideSchema,experiences:experienceSchema,journeys:journeySchema,settings:settingSchema};
function publicRecord(row:any){return {...row.data,id:row.kind==='guides'?Number(row.key)||row.key:row.key,key:row.key,revision:row.revision,updatedAt:row.updatedAt};}
router.get('/content',async(_req,res)=>{
  try {
    const [destinations,categories,records]=await prisma.$transaction([prisma.destination.findMany({include:{category:true,sections:{orderBy:{sortOrder:'asc'}}},orderBy:{id:'asc'}}),prisma.category.findMany({orderBy:{id:'asc'}}),prisma.siteRecord.findMany({orderBy:{createdAt:'asc'}})]);
    const grouped:Record<string,any[]>={guides:[],experiences:[],journeys:[],settings:[]};
    for(const row of records)(grouped[row.kind]??=[]).push(publicRecord(row));
    res.set('Cache-Control','no-store').json({success:true,data:{destinations,categories,...grouped}});
  }catch(e){console.error('Content load failed',e);res.status(503).json({success:false,message:'The guide is temporarily unavailable. Please retry.'});}
});
router.use('/admin/content',requireAdmin);
router.get('/admin/content/activity',async(_req,res)=>{res.json({success:true,data:await prisma.adminChange.findMany({take:100,orderBy:{createdAt:'desc'}})});});
router.get('/admin/content/:kind',async(req,res)=>{
 try{
  const kind=String(req.params.kind);if(!schemas[kind]){res.status(404).json({success:false,message:'Unknown content collection'});return;}
  const data=kind==='destinations'?await prisma.destination.findMany({include:{category:true,sections:{orderBy:{sortOrder:'asc'}}},orderBy:{id:'asc'}}):kind==='categories'?await prisma.category.findMany({orderBy:{id:'asc'}}):(await prisma.siteRecord.findMany({where:{kind},orderBy:{createdAt:'asc'}})).map(publicRecord);
  res.set('Cache-Control','no-store').json({success:true,data});
 }catch(e){console.error(e);res.status(500).json({success:false,message:'Could not load content'});}
});
async function save(req:any,res:any){
 const kind=String(req.params.kind),id=req.params.id?String(req.params.id):null;
 const schema=schemas[kind];if(!schema){res.status(404).json({success:false,message:'Unknown content collection'});return;}
 const input={...req.body};delete input.id;delete input.key;delete input.revision;delete input.updatedAt;delete input.createdAt;if(kind==='destinations')delete input.category;
 if(Array.isArray(input.sections))input.sections=input.sections.map((s:any,i:number)=>({heading:s.heading,content:s.content,sortOrder:i}));
 // Legacy nullable columns must round-trip through the editor without rejecting untouched fields.
 const nullableText=kind==='destinations'?['imageUrl','seoDescription']:kind==='categories'?['description','imageUrl','tag']:[];
 for(const key of nullableText)if(input[key]===null)input[key]='';
 const parsed=schema.safeParse(input);if(!parsed.success){res.status(400).json({success:false,message:parsed.error.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; ')});return;}
 try{
  const result=await prisma.$transaction(async tx=>{
   const fields:any=parsed.data;let result:any;
   if(kind==='destinations'){
    if(!await tx.category.findUnique({where:{id:fields.categoryId}}))throw new Error('Choose an existing category');
    const {sections,...data}=fields;
    if(id){if(!await tx.destination.findUnique({where:{id:Number(id)}}))throw new Error('Record no longer exists');result=await tx.destination.update({where:{id:Number(id)},data:{...data,sections:{deleteMany:{},create:sections}},include:{category:true,sections:true}});}
    else result=await tx.destination.create({data:{...data,sections:{create:sections}},include:{category:true,sections:true}});
   }else if(kind==='categories'){
    if(id){const old=await tx.category.findUnique({where:{id:Number(id)}});if(!old)throw new Error('Record no longer exists');
      result=await tx.category.update({where:{id:Number(id)},data:fields});
      if(old.name!==fields.name){const experiences=await tx.siteRecord.findMany({where:{kind:'experiences'}});for(const row of experiences){const data:any=row.data;if(data.category===old.name)await tx.siteRecord.update({where:{id:row.id},data:{data:{...data,category:fields.name},revision:{increment:1}}});}}
    }else result=await tx.category.create({data:fields});
   }else{
    if(kind==='experiences'&&!await tx.destination.findUnique({where:{id:fields.destinationId}}))throw new Error('Choose an existing destination');
    if(id){const old=await tx.siteRecord.findUnique({where:{kind_key:{kind,key:id}}});if(!old)throw new Error('Record no longer exists');if(Number(req.body.revision)!==old.revision)throw new Error('This record was changed elsewhere. Reload it before saving.');result=await tx.siteRecord.update({where:{id:old.id},data:{data:fields,revision:{increment:1}}});}
    else{const key=kind==='guides'?String(Date.now()):String(req.body.key||randomUUID());if(kind==='settings'&&!/^[a-z0-9-]+$/.test(key))throw new Error('Use a lowercase page key');result=await tx.siteRecord.create({data:{id:`${kind}:${key}`,kind,key,data:fields}});}
    result=publicRecord(result);
   }
   await tx.adminChange.create({data:{actor:req.admin.email,kind,recordId:String(result.id),action:id?'update':'create'}});return result;
  });
  res.status(id?200:201).json({success:true,data:result});
 }catch(e:any){console.error('Content save failed',e);const duplicate=e.code==='P2002';res.status(duplicate?409:400).json({success:false,message:duplicate?'A record with that name or slug already exists':e.code?'Could not save this record':e.message});}
}
router.post('/admin/content/:kind',save);router.put('/admin/content/:kind/:id',save);
router.delete('/admin/content/:kind/:id',async(req:any,res)=>{
 const kind=String(req.params.kind),id=String(req.params.id);if(!schemas[kind]){res.status(404).json({success:false,message:'Unknown content collection'});return;}
 try{
  await prisma.$transaction(async tx=>{
   if(kind==='categories'){
    if(await tx.destination.count({where:{categoryId:Number(id)}}))throw new Error('Move this category’s destinations to another category before deleting it.');
    await tx.category.delete({where:{id:Number(id)}});
   }else if(kind==='destinations'){
    const experiences=await tx.siteRecord.findMany({where:{kind:'experiences'}});
    if(experiences.some(r=>(r.data as any).destinationId===Number(id)))throw new Error('Remove or reassign experiences linked to this destination first.');
    await tx.destination.delete({where:{id:Number(id)}});
   }else{
    if(kind==='settings'&&['home','about'].includes(id))throw new Error('Core page settings can be edited but not deleted.');
    await tx.siteRecord.delete({where:{kind_key:{kind,key:id}}});
   }
   await tx.adminChange.create({data:{actor:req.admin.email,kind,recordId:id,action:'delete'}});
  });res.json({success:true});
 }catch(e:any){res.status(409).json({success:false,message:e.code?'Could not delete this record':e.message});}
});
export default router;
