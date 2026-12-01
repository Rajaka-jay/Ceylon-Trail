import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
const questions = [
 ['Can I explore without an account?', 'Yes. Browse the guide, use the map and keep a draft on this device. Sign in when you want to save a trip across devices.'],
 ['Can I change my itinerary?', 'Edit activities, times, destinations and notes. Lock an activity to protect its schedule and unlock it when you want to change it.'],
 ['Are travel times live?', 'No. Generated transfers are geographic estimates. Check road conditions, opening hours and your actual arrival and departure times before traveling.'],
 ['Does Ceylon Trail book my trip?', 'No. Your itinerary is a planning document. It does not confirm transport, accommodation or activity reservations.'],
 ['Where are my saved places?', 'Signed in travelers save places to their account. Guest favorites stay on this device and can be imported explicitly from the account page.'],
 ['Can I use my plan without a map?', 'Yes. The daily itinerary stays available as a list. You can also export a JSON copy of your trip.'],
];
export default function PlanningStory(){
 const ref=useRef<HTMLElement>(null);
 useEffect(()=>{if(!ref.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('word-visible');observer.unobserve(entry.target);}},{rootMargin:'0px 0px -18% 0px',threshold:1});ref.current.querySelectorAll('[data-word]').forEach(word=>observer.observe(word));return()=>observer.disconnect();},[]);
 return <>
 <section ref={ref} className="planning-story section-wrap" aria-label="Travel at your pace"><p className="caption-3">A LITTLE STRUCTURE. A LOT OF POSSIBILITY.</p><h2 className="heading-2">{'Less time piecing it together.'.split(' ').map((word,i)=><span data-word key={i}>{word} </span>)}<br/>{'More room for the island.'.split(' ').map((word,i)=><span data-word key={i}>{word} </span>)}</h2><p className="body-3">From the first place you save to the day you set off, keep your plans together and leave space for what you find.</p></section>
 <section className="planning-steps section-wrap" aria-labelledby="planning-steps-title"><div><p className="caption-3">FROM A PLACE TO A PLAN</p><h2 id="planning-steps-title" className="heading-2">Make the island yours.</h2></div><div className="planning-steps-grid">{[['Find your places','Browse the coast, hill country and ancient cities. Save the places that feel like your kind of trip.'],['Shape each day','Choose your pace and dates. Review an estimated route, then add your own activities and room to rest.'],['Keep it with you','Save your itinerary to your account, revisit it on another device or export a copy.']].map(([title,copy])=><article key={title}><h3 className="heading-5">{title}</h3><p className="body-3">{copy}</p></article>)}</div></section>
 <section className="planning-faq section-wrap" aria-labelledby="planning-faq-title"><div><p className="caption-3">BEFORE YOUR FIRST PLAN</p><h2 id="planning-faq-title" className="heading-2">A few things to know.</h2></div><div>{questions.map(([q,a])=><details key={q}><summary className="title-3">{q}</summary><p className="body-3">{a}</p></details>)}</div></section>
 <section className="planning-final section-wrap"><p className="caption-3">YOUR NEXT CHAPTER</p><h2 className="heading-2">Start with a place.<br/>Make it a journey.</h2><Link to="/trips/new" className="redesign-primary button-md">Plan my trip</Link><p className="caption-2">Explore first. Create an account when you want to sync.</p></section>
 </>;
}
