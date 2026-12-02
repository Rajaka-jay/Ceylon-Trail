import { Router, type Request, type Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from './db.js';
import { requireTraveler } from './auth.js';
import { assertLockedPreserved, generatePlan, validatePlan, addDays, type PlanDay } from './tripPlanning.js';
import { tripCreateSchema,tripUpdateSchema,revisionSchema } from './tripValidation.js';
import { z } from 'zod';

type TravelerRequest=Request&{traveler:{userId:number}};
const owner=(req:Request)=>(req as TravelerRequest).traveler.userId;
const router=Router();router.use(requireTraveler);router.use((_req,res,next)=>{res.set('Cache-Control','private, no-store');next();});
const include={preference:true,itinerary:{include:{days:{orderBy:{dayNumber:'asc' as const},include:{items:{orderBy:{startMinute:'asc' as const}}}}}}};
class TripError extends Error{constructor(public status:number,message:string){super(message);}}
const jsonDate=(date:Date|null)=>date?date.toISOString().slice(0,10):null;
function daysFromTrip(trip:Prisma.TripGetPayload<{include:typeof include}>):PlanDay[]{return trip.itinerary?.days.map(d=>({...d,date:jsonDate(d.date)}))??[];}
function present(trip:Prisma.TripGetPayload<{include:typeof include}>){const days=daysFromTrip(trip);return {...trip,startDate:jsonDate(trip.startDate),itinerary:trip.itinerary?{...trip.itinerary,days}:null,conflicts:validatePlan(days)};}
const dayData=(days:PlanDay[])=>days.map(d=>({...d,date:d.date?new Date(d.date+'T00:00:00Z'):null,items:{create:d.items}}));
function respondError(res:Response,error:unknown){if(error instanceof TripError){res.status(error.status).json({success:false,message:error.message});return;}if(error instanceof z.ZodError){res.status(400).json({success:false,message:error.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; ')});return;}console.error('Traveler data request failed',error instanceof Error?error.name:'unknown');res.status(500).json({success:false,message:'Could not save your travel data. Please retry.'});}
async function owned(tx:Prisma.TransactionClient,id:string,userId:number){const trip=await tx.trip.findFirst({where:{id,ownerId:userId,deletedAt:null},include});if(!trip)throw new TripError(404,'Trip not found');return trip;}
async function claimRevision(tx:Prisma.TransactionClient,id:string,userId:number,revision:number){const result=await tx.trip.updateMany({where:{id,ownerId:userId,deletedAt:null,revision},data:{revision:{increment:1},updatedAt:new Date()}});if(result.count!==1)throw new TripError(409,'This trip changed on another device. Reload it before saving; your unsaved edits are kept on this screen.');}
router.get('/me/saved-places',async(req,res)=>{try{const rows=await prisma.savedPlace.findMany({where:{userId:owner(req)},select:{destinationId:true},orderBy:{createdAt:'asc'}});res.set('Cache-Control','private, no-store').json({success:true,data:rows.map(r=>r.destinationId)});}catch(e){respondError(res,e);}});
router.post('/me/saved-places/import',async(req,res)=>{try{const {destinationIds}=z.object({destinationIds:z.array(z.number().int().positive()).max(500)}).strict().parse(req.body);const rows=await prisma.destination.findMany({where:{id:{in:destinationIds}},select:{id:true}});await prisma.savedPlace.createMany({data:rows.map(r=>({userId:owner(req),destinationId:r.id})),skipDuplicates:true});res.json({success:true,data:{imported:rows.length}});}catch(e){respondError(res,e);}});
router.put('/me/saved-places/:id',async(req,res)=>{try{const id=z.coerce.number().int().positive().parse(req.params.id);if(!await prisma.destination.findUnique({where:{id}}))throw new TripError(404,'Destination no longer exists');await prisma.savedPlace.upsert({where:{userId_destinationId:{userId:owner(req),destinationId:id}},update:{},create:{userId:owner(req),destinationId:id}});res.json({success:true});}catch(e){respondError(res,e);}});
router.delete('/me/saved-places/:id',async(req,res)=>{try{const id=z.coerce.number().int().positive().parse(req.params.id);await prisma.savedPlace.deleteMany({where:{userId:owner(req),destinationId:id}});res.json({success:true});}catch(e){respondError(res,e);}});
router.get('/me/preparation',async(req,res)=>{try{const rows=await prisma.preparationProgress.findMany({where:{userId:owner(req)},select:{key:true}});res.set('Cache-Control','private, no-store').json({success:true,data:rows.map(r=>r.key)});}catch(e){respondError(res,e);}});
router.put('/me/preparation/:key',async(req,res)=>{try{const key=z.string().regex(/^[a-z0-9-]{1,100}$/).parse(req.params.key);await prisma.preparationProgress.upsert({where:{userId_key:{userId:owner(req),key}},update:{},create:{userId:owner(req),key}});res.json({success:true});}catch(e){respondError(res,e);}});
router.delete('/me/preparation/:key',async(req,res)=>{try{const key=z.string().max(100).parse(req.params.key);await prisma.preparationProgress.deleteMany({where:{userId:owner(req),key}});res.json({success:true});}catch(e){respondError(res,e);}});
router.get('/trips',async(req,res)=>{try{const trips=await prisma.trip.findMany({where:{ownerId:owner(req),deletedAt:null},select:{id:true,name:true,startDate:true,durationDays:true,status:true,revision:true,updatedAt:true},orderBy:{updatedAt:'desc'},take:200});res.set('Cache-Control','private, no-store').json({success:true,data:trips.map(t=>({...t,startDate:jsonDate(t.startDate)}))});}catch(e){respondError(res,e);}});
router.post('/trips',async(req,res)=>{try{
 const input=tripCreateSchema.parse(req.body);const result=await prisma.$transaction(async tx=>{
  if(input.clientId){const existing=await tx.trip.findUnique({where:{id:input.clientId},include});if(existing){if(existing.ownerId===owner(req)&&!existing.deletedAt)return existing;throw new TripError(409,"This draft identifier is already in use. Create a new trip.");}}
  if(await tx.trip.count({where:{ownerId:owner(req),deletedAt:null}})>=200)throw new TripError(409,'You have reached 200 active trips. Archive one before adding another.');
  const ids=[...new Set(input.destinationIds)];let selected=await tx.destination.findMany({where:ids.length?{id:{in:ids}}:{},orderBy:{id:'asc'},take:30});if(ids.length&&selected.length!==ids.length)throw new TripError(400,'A selected destination is no longer available. Refresh the guide and choose again.');
  if(!ids.length&&input.preference.interests.length){const matches=selected.filter(p=>[...p.tags,p.categoryId.toString(),p.bestFor].some(tag=>input.preference.interests.some(i=>tag.toLowerCase().includes(i.toLowerCase()))));if(matches.length)selected=matches;}
  let start=input.startPoint?{id:-1,name:input.startPoint.name,latitude:input.startPoint.latitude,longitude:input.startPoint.longitude,region:'Sri Lanka'}:undefined;
  if(input.startPoint?.destinationId){const origin=await tx.destination.findUnique({where:{id:input.startPoint.destinationId}});if(!origin)throw new TripError(400,'The starting destination is no longer available. Refresh the guide.');start=origin;}
  const days=input.days??generatePlan(selected,input.durationDays,input.startDate,input.preference.pace,start);
  if(input.days){
    if(days.length!==input.durationDays||days.some((d,i)=>d.dayNumber!==i+1||d.date!==(input.startDate?addDays(input.startDate,i):null)))throw new TripError(400,'Draft dates do not match the trip.');
    if(days.some(d=>d.items.some(i=>i.locked)))throw new TripError(400,'Save the draft before locking activities.');
    if(new Set(days.map(d=>d.id)).size!==days.length||new Set(days.flatMap(d=>d.items.map(i=>i.id))).size!==days.flatMap(d=>d.items).length)throw new TripError(400,'Each day and activity needs a unique ID.');
    if(validatePlan(days).some(c=>c.severity==='error'))throw new TripError(422,'Resolve overlapping or after-midnight activities before uploading this draft.');
    const referenced=[...new Set(days.flatMap(d=>d.items.flatMap(i=>i.destinationId==null?[]:[i.destinationId])))];
    if(await tx.destination.count({where:{id:{in:referenced}}})!==referenced.length)throw new TripError(400,'A draft destination no longer exists.');
  }
  if(validatePlan(days).some(c=>c.severity==='error'))throw new TripError(422,"This route cannot fit the available days. Choose closer destinations or add a stopover.");
  const trip=await tx.trip.create({data:{id:input.clientId,ownerId:owner(req),name:input.name,startDate:input.startDate?new Date(input.startDate+'T00:00:00Z'):null,durationDays:input.durationDays,preference:{create:input.preference},itinerary:{create:{status:'estimated',days:{create:dayData(days)}}}},include});return trip;
 },{timeout:20000});res.status(201).json({success:true,data:present(result)});
 }catch(e){respondError(res,e);}});
router.get('/trips/:id',async(req,res)=>{try{const id=z.string().uuid().parse(req.params.id);const trip=await owned(prisma,id,owner(req));res.set('Cache-Control','private, no-store').json({success:true,data:present(trip)});}catch(e){respondError(res,e);}});
router.put('/trips/:id',async(req,res)=>{try{
 const id=z.string().uuid().parse(req.params.id),input=tripUpdateSchema.parse(req.body);
 const result=await prisma.$transaction(async tx=>{
  const old=await owned(tx,id,owner(req));const days=input.days;
  if(new Set(days.map(d=>d.id)).size!==days.length||new Set(days.flatMap(d=>d.items.map(i=>i.id))).size!==days.flatMap(d=>d.items).length)throw new TripError(400,'Each day and activity needs a unique ID.');
  if(days.some((d,i)=>d.dayNumber!==i+1||d.date!==(input.startDate?addDays(input.startDate,i):null)))throw new TripError(400,'Day numbers and dates must follow the trip start date.');
  assertLockedPreserved(daysFromTrip(old),days);
  const errors=validatePlan(days).filter(c=>c.severity==='error');if(errors.length)throw new TripError(422,errors.map(e=>e.message+' '+e.resolution).join(' '));
  const ids=[...new Set(days.flatMap(d=>d.items.map(i=>i.destinationId).filter((n):n is number=>n!=null)))];if(await tx.destination.count({where:{id:{in:ids}}})!==ids.length)throw new TripError(400,'A referenced destination no longer exists. Remove or replace it.');
  await claimRevision(tx,id,owner(req),input.revision);
  if(!old.itinerary)throw new TripError(409,'This trip has no itinerary');
  await tx.itineraryDay.deleteMany({where:{itineraryId:old.itinerary.id}});
  await tx.itinerary.update({where:{id:old.itinerary.id},data:{days:{create:dayData(days)}}});
  await tx.trip.update({where:{id},data:{name:input.name,startDate:input.startDate?new Date(input.startDate+'T00:00:00Z'):null,durationDays:days.length,preference:{upsert:{create:input.preference,update:input.preference}}}});
  return owned(tx,id,owner(req));
 },{timeout:20000});res.json({success:true,data:present(result)});
 }catch(e){if(e instanceof Error&&e.message.startsWith('Unlock'))respondError(res,new TripError(409,e.message));else respondError(res,e);}});
router.patch('/trips/:id/items/:itemId/lock',async(req,res)=>{try{const id=z.string().uuid().parse(req.params.id),itemId=z.string().uuid().parse(req.params.itemId);const body=z.object({revision:z.number().int().positive(),locked:z.boolean()}).strict().parse(req.body);const result=await prisma.$transaction(async tx=>{const trip=await owned(tx,id,owner(req));if(!trip.itinerary?.days.some(d=>d.items.some(i=>i.id===itemId)))throw new TripError(404,'Activity not found');await claimRevision(tx,id,owner(req),body.revision);await tx.itineraryItem.update({where:{id:itemId},data:{locked:body.locked}});return owned(tx,id,owner(req));});res.json({success:true,data:present(result)});}catch(e){respondError(res,e);}});
router.delete('/trips/:id',async(req,res)=>{try{const id=z.string().uuid().parse(req.params.id);const {revision}=revisionSchema.parse(req.body);await prisma.$transaction(async tx=>{await owned(tx,id,owner(req));await claimRevision(tx,id,owner(req),revision);await tx.trip.update({where:{id},data:{deletedAt:new Date(),status:'archived'}});});res.json({success:true,message:'Trip archived'});}catch(e){respondError(res,e);}});
export default router;
