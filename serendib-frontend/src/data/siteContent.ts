export type Experience = { id: string; title: string; category: string; destinationId: number; location: string; duration: string; description: string; image: string };
export type Journey = { id: string; title: string; days: string; route: string; image: string; tag: string };
export type InterestCategory = { id:number; name:string; line:string; image:string; fallback:string; tag:string };
export let experienceItems: Experience[] = [];
export let journeys: Journey[] = [];
export let interestCategories: InterestCategory[] = [];
export let pageSettings: Record<string,Record<string,string>> = {};
export function setSiteContent(data: {experiences:Experience[];journeys:Journey[];categories:{id:number;name:string;description:string|null;imageUrl?:string|null;tag?:string|null}[];settings:({id:string}&Record<string,unknown>)[]}) {
 experienceItems=data.experiences; journeys=data.journeys;
 interestCategories=data.categories.map(c=>({id:c.id,name:c.name,line:c.description??'',image:c.imageUrl??'',fallback:c.imageUrl??'',tag:c.tag??c.name.toLowerCase()}));
 pageSettings=Object.fromEntries(data.settings.map(row=>[row.id,Object.fromEntries(Object.entries(row).filter((entry): entry is [string,string] => typeof entry[1]==='string'))]));
}
