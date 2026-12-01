import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Bookmark, Heart, MapPin } from "lucide-react";
import { Navigate, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
const DestinationDetails=lazy(()=>import("./pages/DestinationDetails"));
const Guides=lazy(()=>import("./pages/Guides"));
const GuideDetails=lazy(()=>import("./pages/GuideDetails"));
const AdminContent=lazy(()=>import("./pages/AdminContent"));
const AdminDashboard=lazy(()=>import("./pages/AdminDashboard"));
const AdminLogin=lazy(()=>import("./pages/AdminLogin"));
const Explore=lazy(()=>import("./pages/Explore"));
const LocationsPage=lazy(()=>import("./pages/LocationsPage"));
const Experiences=lazy(()=>import("./pages/Experiences"));
const TravelDesk=lazy(()=>import("./pages/TravelDesk"));
const UserAccess=lazy(()=>import("./pages/UserAccess"));
const About=lazy(()=>import("./pages/About"));
const Trips=lazy(()=>import("./pages/Trips"));
const TripCreate=lazy(()=>import("./pages/TripCreate"));
const TripDetail=lazy(()=>import("./pages/TripDetail"));
import ProtectedRoute from "./components/ProtectedRoute";
import BrandMark from "./components/BrandMark";
import { getDestinations, type Destination } from "./api/destinations";
import { useSavedPlaces } from "./hooks/useSavedPlaces";
import { toggleSavedPlace, setSavedPlace } from "./api/savedPlaces";
import { places } from "./data/travelPlaces";

import HomePage from "./home/HomePage";

function SavedPage() {
  const { ids: favoriteIds } = useSavedPlaces();
  const [remotePlaces, setRemotePlaces] = useState<Destination[]>([]);
  useEffect(() => { getDestinations().then(setRemotePlaces).catch(() => undefined); }, []);
  const savedPlaces = favoriteIds.map((id) => places.find((place) => place.id === id) ?? remotePlaces.find((place) => place.id === id)).filter((place): place is Destination => Boolean(place));
  function remove(id: number) { setSavedPlace(id, false); }
  return <div className="trail-app"><header className="trail-header"><a href="/Ceylon-Trail/#/" className="trail-brand"><BrandMark className="brand-emblem" /><span><b>CEYLON TRAIL</b><small>THE ISLAND, WELL FOUND</small></span></a><a className="plan-top-button" href="/Ceylon-Trail/#/">Back to the island <ArrowRight size={15} /></a></header><main className="saved-page"><div className="section-wrap" style={{paddingTop:64,paddingBottom:90}}><p className="section-overline">YOUR TRAVEL LIST</p><h1 style={{font:"500 clamp(42px,7vw,70px) var(--serif)",color:"var(--trail-forest)"}}>Saved <em style={{color:"#b66a4c"}}>places.</em></h1><p style={{color:"#718078",fontSize:13}}>Keep the places you want to remember for your next island journey.</p>{savedPlaces.length === 0 ? <div className="no-results"><Bookmark /><h3>No saved places yet</h3><p>Tap the heart on a place to keep it here for later.</p><a className="dark-cta" href="/Ceylon-Trail/#/">Explore places <ArrowRight size={15} /></a></div> : <div className="curated-grid">{savedPlaces.map((place) => { const known=places.find((item)=>item.id===place.id); const image=place.imageUrl || "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85"; return <article className="place-card tilt-card" key={place.id}><img src={image} alt={place.name} style={{width:"100%",height:220,objectFit:"cover"}} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85"; }} /><div className="place-card-body"><div className="place-location"><MapPin size={13}/>{place.location}</div><h3>{place.name}</h3><p>{place.shortDescription}</p><button className="place-read" onClick={()=>remove(place.id)}><Heart size={15} fill="currentColor"/> Remove from saved</button>{known && <a className="place-read" href="/Ceylon-Trail/#/">Back to island guide <ArrowRight size={15}/></a>}</div></article>; })}</div>}</div></main></div>;
}

function DestinationDetailsRoute() {
  const { ids: favoriteIds } = useSavedPlaces();

  function toggleFavorite(destinationId: number) { toggleSavedPlace(destinationId); }

  return <DestinationDetails favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} />;
}

function LegacySectionRedirect() {
  const location = useLocation();
  const section = location.pathname.split("/").filter(Boolean).join("/");
  const legacySections = new Set(["top", "discover", "places", "journeys", "planner", "field-notes"]);

  if (legacySections.has(section)) {
    return <Navigate to={`/?section=${section}`} replace />;
  }
  return <Navigate to="/" replace />;
}

export default function App({ contentVersion }: { contentVersion: number }) {
  const { pathname, key } = useLocation();
  const navigation = useNavigationType();
  const scrollOffsets = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const previousMode = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.scrollTo({ top: navigation === "POP" ? (scrollOffsets.current.get(key) ?? 0) : 0, behavior: "instant" });
    const remember = () => {
      scrollOffsets.current.set(key, window.scrollY);
      if (scrollOffsets.current.size > 70) {
        const oldest = scrollOffsets.current.keys().next().value;
        if (oldest) scrollOffsets.current.delete(oldest);
      }
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      history.scrollRestoration = previousMode;
      window.removeEventListener("scroll", remember);
    };
  }, [key, navigation]);

  const routeVersion = pathname === "/" || pathname.startsWith("/admin") ? undefined : contentVersion;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let activeCard: HTMLElement | null = null;
    const resetCard = (card: HTMLElement) => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
      card.style.setProperty("--spot-x", "50%");
      card.style.setProperty("--spot-y", "50%");
      card.classList.remove("is-tilting");
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = event.target instanceof Element
        ? event.target.closest<HTMLElement>(".tilt-card")
        : null;
      if (activeCard && activeCard !== target) resetCard(activeCard);
      activeCard = target;
      if (!target) return;

      const bounds = target.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      target.style.setProperty("--tilt-x", `${((0.5 - y) * 6).toFixed(2)}deg`);
      target.style.setProperty("--tilt-y", `${((x - 0.5) * 7).toFixed(2)}deg`);
      target.style.setProperty("--spot-x", `${(x * 100).toFixed(1)}%`);
      target.style.setProperty("--spot-y", `${(y * 100).toFixed(1)}%`);
      target.classList.add("is-tilting");
    };
    const onPointerOut = (event: PointerEvent) => {
      if (!activeCard) return;
      const nextTarget = event.relatedTarget;
      if (!(nextTarget instanceof Node) || !activeCard.contains(nextTarget)) {
        resetCard(activeCard);
        activeCard = null;
      }
    };
    const onBlur = () => {
      if (activeCard) resetCard(activeCard);
      activeCard = null;
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("blur", onBlur);
      if (activeCard) resetCard(activeCard);
    };
  }, []);

  return <Suspense fallback={<main className="route-skeleton" role="status" aria-label="Loading page"><span/><span/><span/><p>Opening Ceylon Trail…</p></main>}><Routes key={routeVersion}><Route path="/" element={<HomePage />} /><Route path="/trips" element={<Trips />} /><Route path="/trips/new" element={<TripCreate />} /><Route path="/trips/:id" element={<TripDetail />} /><Route path="/saved" element={<SavedPage />} /><Route path="/explore" element={<Explore />} /><Route path="/locations" element={<LocationsPage />} /><Route path="/experiences" element={<Experiences />} /><Route path="/travel-desk" element={<TravelDesk />} /><Route path="/about" element={<About />} /><Route path="/guides" element={<Guides />} /><Route path="/guides/:slug" element={<GuideDetails />} /><Route path="/destinations/:id" element={<DestinationDetailsRoute />} /><Route path="/admin/login" element={<AdminLogin />} /><Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} /><Route path="/admin/destinations" element={<ProtectedRoute><AdminContent fixedKind="destinations" /></ProtectedRoute>} /><Route path="/admin/content/:kind" element={<ProtectedRoute><AdminContent /></ProtectedRoute>} /><Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} /><Route path="/login" element={<UserAccess />} /><Route path="/register" element={<UserAccess />} /><Route path="/account" element={<UserAccess />} /><Route path="*" element={<LegacySectionRedirect />} /></Routes></Suspense>;
}
