import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowRight, Bookmark, Check, ChevronRight, Compass, Heart, MapPin, Menu, Search, Sparkles, TrainFront, X } from "lucide-react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import DestinationDetails from "./pages/DestinationDetails";
import Guides from "./pages/Guides";
import GuideDetails from "./pages/GuideDetails";
import AdminDestinations from "./pages/AdminDestinations";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogin from "./pages/AdminLogin";
import Explore from "./pages/Explore";
import LocationsPage from "./pages/LocationsPage";
import Experiences from "./pages/Experiences";
import TravelDesk from "./pages/TravelDesk";
import UserAccess from "./pages/UserAccess";
import About from "./pages/About";
import ProtectedRoute from "./components/ProtectedRoute";
import UserAccountLink from "./components/UserAccountLink";
import BrandMark from "./components/BrandMark";
import TripRouteMap from "./components/TripRouteMap";
import { getDestinations, type Destination } from "./api/destinations";
import { places, type Place } from "./data/travelPlaces";

const categories = [
  { name: "Culture & heritage", line: "Ancient cities, temples & living traditions", image: "https://traveltaleslanka.com/wp-content/uploads/2023/09/final-dl.beatsnoop.com-cjRkNX5r0K.jpg", fallback: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=1000&q=85", tag: "culture" },
  { name: "Beach & coast", line: "Warm water, surf breaks & quiet coves", image: "https://travelnation.fr/sites/default/files/sri_lanka_nilaveli_beach_trincmalee.jpg", fallback: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1000&q=85", tag: "beach" },
  { name: "Nature & adventure", line: "Tea trails, waterfalls & highland walks", image: "https://cdn.kimkim.com/files/a/images/5b45731b3cd0909d725e57fa311ddb109d87fecb/original-287ed71f475c9270e007a20f899e5c11.jpg", fallback: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85", tag: "nature" },
  { name: "Wildlife & safari", line: "National parks & wild encounters", image: "https://ceylonroute.com/images/blog/seo/v7/wildlife-safari.png", fallback: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=1000&q=85", tag: "wildlife" },
];
const packages = [
  { title: "The island in a week", days: "7 days", route: "Colombo · Sigiriya · Kandy · Ella · Galle", image: "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85", tag: "First visit" },
  { title: "Wild places, slow mornings", days: "5 days", route: "Wilpattu · Cultural Triangle · Yala", image: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=1100&q=85", tag: "Wildlife" },
  { title: "The east coast escape", days: "10 days", route: "Trincomalee · Pasikudah · Arugam Bay", image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1100&q=85", tag: "Sea & surf" },
];
const aliases: Record<string, string> = { "thresch-incomalee": "trincomalee", trinco: "trincomalee", "sri lanka": "" };
const interests = ["Culture", "Beach", "Nature", "Wildlife", "Adventure"];
const fallbackData = places as Destination[];

function readIds(key: string): number[] {
  try { return JSON.parse(localStorage.getItem(key) ?? "[]") as number[]; } catch { return []; }
}

function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [destinations, setDestinations] = useState<Destination[]>(fallbackData);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [favorites, setFavorites] = useState<number[]>(() => readIds("serendib-favorites"));
  const [planned, setPlanned] = useState<number[]>(() => readIds("ceylon-trail-plan"));
  const [activePlace, setActivePlace] = useState<Place | null>(null);
  const [showPlanner, setShowPlanner] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [tripDays, setTripDays] = useState(7);
  const [pace, setPace] = useState("Balanced");
  const [budget, setBudget] = useState("Mid-range");
  const [travellers, setTravellers] = useState("Couple");
  const [selectedInterests, setSelectedInterests] = useState<string[]>(["Culture", "Nature"]);
  const [itinerary, setItinerary] = useState<Place[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAllPlaces, setShowAllPlaces] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    getDestinations().then((data) => { if (data.length) setDestinations(data); }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (new URLSearchParams(location.search).get("planner") === "1") setShowPlanner(true);
  }, [location.search]);

  useEffect(() => {
    const section = new URLSearchParams(location.search).get("section");
    if (!section) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
      navigate("/", { replace: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.search, navigate]);

  useEffect(() => {
    const updateProgress = () => {
      const available = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(available > 0 ? window.scrollY / available : 0);
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll(".reveal-on-scroll"));
    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [category, destinations.length, showAllPlaces, query]);

  const enrichedPlaces = useMemo(() => {
    const known = new Map(places.map((place) => [place.name.toLowerCase(), place]));
    const additional = destinations.filter((item) => !known.has(item.name.toLowerCase()));
    const curated = places.map((place) => {
      const remote = destinations.find((item) => item.name.toLowerCase() === place.name.toLowerCase());
      return remote ? { ...place, ...remote, id: place.id, category: place.category, tags: place.tags } : place;
    });
    return [...curated, ...additional.map((item) => ({
      ...item, tags: [item.category?.name?.toLowerCase() ?? "explore"], duration: "Half day", bestFor: item.category?.name ?? "Exploring", region: item.location.split("·").pop()?.trim() ?? "Sri Lanka",
    } as Place))];
  }, [destinations]);

  const filtered = useMemo(() => {
    const rawQuery = query.trim().toLowerCase();
    const normalizedQuery = aliases[rawQuery] ?? rawQuery;
    return enrichedPlaces.filter((place) => {
      const text = [place.name, place.location, place.shortDescription, place.category?.name, ...place.tags].join(" ").toLowerCase();
      const matchQuery = !normalizedQuery || text.includes(normalizedQuery) || (normalizedQuery === "" && rawQuery === "sri lanka");
      const matchCategory = category === "All" || place.category?.name === category;
      return matchQuery && matchCategory;
    });
  }, [category, enrichedPlaces, query]);

  const suggestions = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (text.length < 2 || !suggestionsOpen) return [];
    const normalized = aliases[text] ?? text;
    return enrichedPlaces.filter((place) => place.name.toLowerCase().includes(normalized) || place.location.toLowerCase().includes(normalized)).slice(0, 4);
  }, [enrichedPlaces, query, suggestionsOpen]);

  function toggleFavorite(id: number) {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      localStorage.setItem("serendib-favorites", JSON.stringify(next));
      return next;
    });
  }
  function togglePlan(id: number) {
    setPlanned((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      localStorage.setItem("ceylon-trail-plan", JSON.stringify(next));
      return next;
    });
  }
  function startSearch(event: FormEvent) {
    event.preventDefault();
    setSuggestionsOpen(false);
    document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });
  }
  function buildTrip() {
    const wanted = selectedInterests.map((item) => item.toLowerCase());
    const matches = enrichedPlaces.filter((place) => place.tags.some((tag) => wanted.some((interest) => tag.includes(interest) || interest.includes(tag))));
    const pool = matches.length ? matches : enrichedPlaces;
    const countPerDay = pace === "Relaxed" ? 1 : pace === "Fast-paced" ? 3 : 2;
    const limit = Math.min(tripDays * countPerDay, pool.length);
    const ordered = [...pool].sort((a, b) => {
      const order = ["Cultural Triangle", "Hill Country", "South Coast", "East Coast", "Southeast"];
      return order.indexOf(a.region) - order.indexOf(b.region);
    });
    const pinned = planned.map((id) => enrichedPlaces.find((place) => place.id === id)).filter((place): place is Place => Boolean(place));
    const selected = [...new Map([...pinned, ...ordered].map((place) => [place.id, place])).values()].slice(0, Math.max(limit, pinned.length));
    setItinerary(selected);
  }
  const shownPlaces = showAllPlaces ? filtered : filtered.slice(0, 6);

  return (
    <div className="trail-app">
      <div className="site-scroll-progress" aria-hidden="true" style={{ transform: `scaleX(${scrollProgress})` }} />
      <div className="announcement"><span className="announcement-dot" /><span className="announcement-primary">A little island with a lot of ways to get lost</span><span className="announcement-secondary"><span className="announcement-sep">·</span> Find your own way in <ArrowRight size={13} /></span></div>
      <header className="trail-header">
        <Link to="/" className="trail-brand" aria-label="Ceylon Trail home"><BrandMark className="brand-emblem" /><span><b>CEYLON TRAIL</b><small>THE ISLAND, WELL FOUND</small></span></Link>
        <button className="mobile-menu-trigger" type="button" aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileOpen} aria-controls="home-navigation" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X /> : <Menu />}</button>
        <nav id="home-navigation" className={mobileOpen ? "trail-nav is-open" : "trail-nav"} aria-label="Main navigation">
          <button type="button" onClick={() => { setMobileOpen(false); document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" }); }}>Places</button><Link to="/locations" onClick={() => setMobileOpen(false)}>Locations</Link><button type="button" onClick={() => { setMobileOpen(false); document.getElementById("journeys")?.scrollIntoView({ behavior: "smooth" }); }}>Journeys</button><Link to="/experiences" onClick={() => setMobileOpen(false)}>Experiences</Link><Link to="/travel-desk" onClick={() => setMobileOpen(false)}>Travel desk</Link><button type="button" onClick={() => { setMobileOpen(false); setShowPlanner(true); }}>Plan my trip</button><button type="button" onClick={() => { setMobileOpen(false); document.getElementById("field-notes")?.scrollIntoView({ behavior: "smooth" }); }}>Field notes</button>
        </nav>
        <div className="trail-header-actions"><UserAccountLink /><button className="saved-shortcut" aria-label={`Saved places (${favorites.length})`} onClick={() => navigate("/saved")}><Bookmark size={19} /><span className="saved-label">Saved</span><span className="saved-count">{favorites.length}</span></button><button className="plan-top-button" onClick={() => { setShowPlanner(true); setMobileOpen(false); }}>Plan my trip <ArrowRight size={15} /></button></div>
      </header>

      <main id="top">
        <section className="trail-hero">
          <img className="hero-photo" src={`${import.meta.env.BASE_URL}images/sigiriya-hero.webp`} alt="Sigiriya rock rising above the forest, seen from Pidurangala in Sri Lanka" width="1920" height="1440" fetchPriority="high" />
          <div className="hero-shade" />
          <div className="hero-copy">
            <p className="hero-kicker"><span /> SRI LANKA · 6°N 80°E</p>
            <h1>A small island.<br /><em>A thousand</em><br />ways to feel it.</h1>
            <p className="hero-subcopy">Find the quiet beach, the train window seat, the little place you’ll still talk about years from now.</p>
            <form className="hero-searchbox" onSubmit={startSearch}>
              <Search size={19} />
              <div className="search-field"><label htmlFor="hero-search">WHERE TO?</label><input id="hero-search" value={query} onChange={(event) => { setQuery(event.target.value); setSuggestionsOpen(true); }} onFocus={() => setSuggestionsOpen(true)} onBlur={() => window.setTimeout(() => setSuggestionsOpen(false), 140)} placeholder="Try Ella, Sigiriya, or the coast" autoComplete="off" /></div>
              <button type="submit">Find your place <ArrowRight size={17} /></button>
              {suggestions.length > 0 && <div className="search-suggestions">{suggestions.map((place) => <button type="button" key={place.id} onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(place.name); setSuggestionsOpen(false); const match = places.find((item) => item.name === place.name); setActivePlace(match ?? { ...place, tags: [], duration: "Half day", bestFor: place.category?.name ?? "Exploring", region: place.location }); }}>{place.name}<small>{place.location}</small></button>)}</div>}
            </form>
            <div className="hero-notes"><span><Check size={14} /> Made for curious travellers</span><span>Scroll to wander <ArrowDown size={13} /></span></div>
          </div>
          <div className="hero-caption"><span>01 / 04</span><span>SIGIRIYA · SRI LANKA</span></div>
          <div className="hero-photo-credit">Photo: Kavish malaka · Wikimedia Commons · CC BY-SA 4.0</div>
          <div className="hero-stamp"><Compass size={20} /><span>GOOD PLACES.<br />GOOD PACE.</span></div>
        </section>

        <section className="intro-strip reveal-on-scroll"><img className="intro-photo" src="https://traveltaleslanka.com/wp-content/uploads/2023/09/final-dl.beatsnoop.com-cjRkNX5r0K.jpg" alt="" loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=300&q=80"; }} /><p>Not just a list of places.<br /><strong>A little help finding your kind of island.</strong></p><span className="intro-side">CURATED WITH CARE<br />UPDATED FOR YOUR NEXT JOURNEY</span></section>

        <section className="interest-section section-wrap reveal-on-scroll" id="discover">
          <div className="section-heading-row"><div><p className="section-overline">PICK A PATH</p><h2>What are you <em>in the mood for?</em></h2></div><p className="section-aside">The island is small enough to cross, and big enough to surprise you at every turn.</p></div>
          <div className="interest-grid">{categories.map((item, index) => <button className="interest-card" key={item.name} onClick={() => { setCategory(item.name); document.getElementById("places")?.scrollIntoView({ behavior: "smooth" }); }}><span className="interest-count">0{index + 1}</span><span className="interest-photo-wrap"><img className="interest-photo" src={item.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = item.fallback; }} /></span><b>{item.name}</b><small>{item.line}</small><span className="interest-arrow"><ArrowRight size={18} /></span></button>)}</div>
        </section>

        <section className="places-section reveal-on-scroll" id="places">
          <div className="section-wrap">
            <div className="section-heading-row places-title-row"><div><p className="section-overline">THE ISLAND, YOUR WAY</p><h2>Places that <em>stay with you.</em></h2></div><button className="quiet-link" onClick={() => { setShowAllPlaces(true); document.getElementById("places")?.scrollIntoView({ behavior: "smooth" }); }}>Explore the full guide <ArrowRight size={16} /></button></div>
            <div className="place-filters"><button className={category === "All" ? "filter-pill active" : "filter-pill"} onClick={() => setCategory("All")}>Everything</button>{categories.map((item) => <button key={item.name} className={category === item.name ? "filter-pill active" : "filter-pill"} onClick={() => setCategory(item.name)}>{item.name}</button>)}</div>
            <div className="curated-grid">{shownPlaces.map((place, index) => {
              const known = places.find((item) => item.name.toLowerCase() === place.name.toLowerCase());
              const image = place.imageUrl || "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85";
              return <article className={index === 0 ? "place-card place-card-feature tilt-card" : "place-card tilt-card"} key={place.id}>
                <button className="place-image-button" onClick={() => setActivePlace(known ?? { ...place, tags: [], duration: "Half day", bestFor: place.category?.name ?? "Exploring", region: place.location })} aria-label={"View " + place.name}><img src={image} alt={place.name} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85"; }} /><span className="place-label">{place.category?.name ?? "Island guide"}</span></button>
                <button className={favorites.includes(place.id) ? "place-save is-saved" : "place-save"} onClick={() => toggleFavorite(place.id)} aria-label={favorites.includes(place.id) ? "Remove saved place" : "Save place"} aria-pressed={favorites.includes(place.id)}><Heart size={17} fill={favorites.includes(place.id) ? "currentColor" : "none"} /></button>
                <div className="place-card-body"><div className="place-location"><MapPin size={13} />{place.location}</div><h3>{place.name}</h3><p>{place.shortDescription}</p><button className="place-read" onClick={() => setActivePlace(known ?? { ...place, tags: [], duration: "Half day", bestFor: place.category?.name ?? "Exploring", region: place.location })}>Get to know it <ArrowRight size={15} /></button></div>
              </article>;
            })}</div>
            {shownPlaces.length === 0 && <div className="no-results"><Compass /><h3>No places found yet</h3><p>Try another search or choose a different island mood.</p><button onClick={() => { setQuery(""); setCategory("All"); }}>Clear filters</button></div>}
            {filtered.length > 6 && !showAllPlaces && <button className="load-more-button" onClick={() => setShowAllPlaces(true)}>See all {filtered.length} places <ArrowRight size={16} /></button>}
          </div>
        </section>

        <section className="journeys-section section-wrap reveal-on-scroll" id="journeys">
          <div className="section-heading-row"><div><p className="section-overline">A GOOD PLACE TO START</p><h2>Journeys, <em>already taking shape.</em></h2></div><p className="section-aside">A few thoughtful routes for your first sketch. Make them yours with the trip planner.</p></div>
          <div className="journey-grid">{packages.map((item, index) => <article className="journey-card tilt-card" key={item.title}><div className="journey-image"><img src={item.image} alt="" loading="lazy" /><span>{item.tag}</span></div><div className="journey-body"><div className="journey-meta"><span>{item.days}</span><span>0{index + 1}</span></div><h3>{item.title}</h3><p>{item.route}</p><button onClick={() => { setTripDays(Number.parseInt(item.days, 10)); setShowPlanner(true); }}>Make it your own <ArrowRight size={15} /></button></div></article>)}</div>
        </section>

        <section className="planner-banner reveal-on-scroll" id="planner"><div className="planner-banner-art"><img src="https://cdn.kimkim.com/files/a/images/5b45731b3cd0909d725e57fa311ddb109d87fecb/original-287ed71f475c9270e007a20f899e5c11.jpg" alt="A train crossing tea plantations in Sri Lanka’s hill country" loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1100&q=85"; }} /></div><div className="planner-banner-copy"><p className="section-overline">YOUR TRIP, YOUR RHYTHM</p><h2>Somewhere between<br /><em>a plan and a detour.</em></h2><p>Tell us what you love and how long you have. We’ll sketch a route that keeps the long drives in check.</p><button className="dark-cta" onClick={() => setShowPlanner(true)}>Build my island route <ArrowRight size={16} /></button></div><div className="planner-number">02 <span>/ 04</span></div></section>

        <section className="travel-notes section-wrap reveal-on-scroll" id="field-notes"><div className="notes-head"><p className="section-overline">BEFORE YOU GO</p><h2>A few useful <em>little things.</em></h2><p>Thoughtful travel begins with simple, up-to-date information.</p></div><div className="notes-grid"><button type="button" onClick={() => setShowPlanner(true)}><span>01</span><b>Sketch your island route</b><p>Choose your interests and trip length, then explore the matching stops on your map.</p><ChevronRight /></button><Link to="/travel-desk"><span>02</span><b>Open the Travel Desk</b><p>Use the built-in weather, currency, distance and preparation tools.</p><ChevronRight /></Link><Link to="/explore"><span>03</span><b>Explore the island guide</b><p>Browse destinations, save places and build a shortlist for your trip.</p><ChevronRight /></Link></div></section>
      </main>
      <footer className="trail-footer"><div className="footer-brand"><BrandMark className="brand-emblem" /><span><b>CEYLON TRAIL</b><small>THE ISLAND, WELL FOUND</small></span></div><p>A field guide to the island we call home.</p><div className="footer-links"><button type="button" onClick={() => document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" })}>Explore</button><button type="button" onClick={() => document.getElementById("planner")?.scrollIntoView({ behavior: "smooth" })}>Trip planner</button><Link to="/experiences">Experiences</Link><Link to="/travel-desk">Travel desk</Link><Link to="/about">About</Link><Link to="/travel-desk">Travel tools</Link></div><small className="copyright">© 2026 Ceylon Trail · Made with care in Sri Lanka</small></footer>

      {activePlace && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActivePlace(null); }}><section className="place-modal" role="dialog" aria-modal="true" aria-label={activePlace.name}><button className="modal-close" onClick={() => setActivePlace(null)} aria-label="Close details"><X /></button><img src={activePlace.imageUrl || "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85"} alt={activePlace.name} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85"; }} /><div className="modal-content"><p className="section-overline">{activePlace.category?.name} · {activePlace.region}</p><h2>{activePlace.name}</h2><p>{activePlace.shortDescription}</p><div className="modal-facts"><span><MapPin />{activePlace.location}</span><span><Compass />{activePlace.duration}</span><span><Sparkles />{activePlace.bestFor}</span></div><div className="modal-actions"><button className="dark-cta" onClick={() => { if (!planned.includes(activePlace.id)) togglePlan(activePlace.id); setShowPlanner(true); setActivePlace(null); }}>Add to my route <ArrowRight size={16} /></button><button className="modal-save" onClick={() => toggleFavorite(activePlace.id)}><Heart size={16} fill={favorites.includes(activePlace.id) ? "currentColor" : "none"} /> {favorites.includes(activePlace.id) ? "Saved" : "Save place"}</button></div></div></section></div>}

      {showPlanner && <div className="modal-backdrop planner-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPlanner(false); }}><section className="planner-modal" role="dialog" aria-modal="true" aria-label="Build your trip"><button className="modal-close" onClick={() => setShowPlanner(false)} aria-label="Close planner"><X /></button><div className="planner-modal-heading"><p className="section-overline">A ROUTE THAT FEELS LIKE YOU</p><h2>Let’s plan a <em>little escape.</em></h2><p>Start with a few choices. You can change everything later.</p></div><div className="planner-form"><label className="days-label">How many days? <span>{tripDays} days</span><input type="range" min="1" max="30" value={tripDays} onChange={(event) => { setTripDays(Number(event.target.value)); setItinerary([]); }} /></label><fieldset><legend>What calls to you?</legend><div className="interest-options">{interests.map((item) => <button type="button" key={item} className={selectedInterests.includes(item) ? "option-chip selected" : "option-chip"} onClick={() => setSelectedInterests((current) => current.includes(item) ? current.filter((interest) => interest !== item) : [...current, item])}>{selectedInterests.includes(item) && <Check size={14} />}{item}</button>)}</div></fieldset><div className="planner-selects"><label>Your pace<select value={pace} onChange={(event) => setPace(event.target.value)}><option>Relaxed</option><option>Balanced</option><option>Fast-paced</option></select></label><label>Travel style<select value={budget} onChange={(event) => setBudget(event.target.value)}><option>Backpacker</option><option>Mid-range</option><option>Comfort</option></select></label><label>Who’s going?<select value={travellers} onChange={(event) => setTravellers(event.target.value)}><option>Solo</option><option>Couple</option><option>Family</option><option>Group</option></select></label></div><button className="dark-cta generate-trip" onClick={buildTrip}>Sketch my route <Sparkles size={16} /></button>{itinerary.length > 0 && <div className="itinerary-result"><div className="itinerary-title"><div><p className="section-overline">YOUR FIRST DRAFT · {budget.toUpperCase()} · {travellers.toUpperCase()}</p><h3>A route with room to breathe</h3></div><button onClick={() => setItinerary([])}>Edit choices</button></div><p className="itinerary-note"><TrainFront size={15} /> Travel time varies by road and rail. Leave space between regions and check current transport updates.</p><ol>{itinerary.map((place, index) => <li key={place.id}><span className="day-number">DAY {Math.floor(index / (pace === "Relaxed" ? 1 : pace === "Fast-paced" ? 3 : 2)) + 1}</span><div><b>{place.name}</b><small>{place.region} · {place.duration}</small></div><button onClick={() => togglePlan(place.id)} aria-label="Save this stop">{planned.includes(place.id) ? <Check size={17} /> : <Bookmark size={17} />}</button></li>)}</ol><p className="planner-disclaimer">A planning sketch, not a live booking or transport schedule. Confirm opening days, seasonal conditions and transport before setting out.</p><TripRouteMap itinerary={itinerary} /></div>}</div></section></div>}
    </div>
  );
}


function SavedPage() {
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => readIds("serendib-favorites"));
  const [remotePlaces, setRemotePlaces] = useState<Destination[]>([]);
  useEffect(() => { getDestinations().then(setRemotePlaces).catch(() => undefined); }, []);
  const savedPlaces = favoriteIds.map((id) => places.find((place) => place.id === id) ?? remotePlaces.find((place) => place.id === id)).filter((place): place is Destination => Boolean(place));
  function remove(id: number) {
    const next = favoriteIds.filter((item) => item !== id);
    setFavoriteIds(next);
    localStorage.setItem("serendib-favorites", JSON.stringify(next));
  }
  return <div className="trail-app"><header className="trail-header"><a href="/Ceylon-Trail/#/" className="trail-brand"><BrandMark className="brand-emblem" /><span><b>CEYLON TRAIL</b><small>THE ISLAND, WELL FOUND</small></span></a><a className="plan-top-button" href="/Ceylon-Trail/#/">Back to the island <ArrowRight size={15} /></a></header><main className="saved-page"><div className="section-wrap" style={{paddingTop:64,paddingBottom:90}}><p className="section-overline">YOUR TRAVEL LIST</p><h1 style={{font:"500 clamp(42px,7vw,70px) var(--serif)",color:"var(--trail-forest)"}}>Saved <em style={{color:"#b66a4c"}}>places.</em></h1><p style={{color:"#718078",fontSize:13}}>Keep the places you want to remember for your next island journey.</p>{savedPlaces.length === 0 ? <div className="no-results"><Bookmark /><h3>No saved places yet</h3><p>Tap the heart on a place to keep it here for later.</p><a className="dark-cta" href="/Ceylon-Trail/#/">Explore places <ArrowRight size={15} /></a></div> : <div className="curated-grid">{savedPlaces.map((place) => { const known=places.find((item)=>item.id===place.id); const image=place.imageUrl || "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85"; return <article className="place-card tilt-card" key={place.id}><img src={image} alt={place.name} style={{width:"100%",height:220,objectFit:"cover"}} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=1100&q=85"; }} /><div className="place-card-body"><div className="place-location"><MapPin size={13}/>{place.location}</div><h3>{place.name}</h3><p>{place.shortDescription}</p><button className="place-read" onClick={()=>remove(place.id)}><Heart size={15} fill="currentColor"/> Remove from saved</button>{known && <a className="place-read" href="/Ceylon-Trail/#/">Back to island guide <ArrowRight size={15}/></a>}</div></article>; })}</div>}</div></main></div>;
}

function DestinationDetailsRoute() {
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => readIds("serendib-favorites"));

  function toggleFavorite(destinationId: number) {
    setFavoriteIds((current) => {
      const next = current.includes(destinationId)
        ? current.filter((id) => id !== destinationId)
        : [...current, destinationId];
      localStorage.setItem("serendib-favorites", JSON.stringify(next));
      return next;
    });
  }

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

export default function App() {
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

  return <Routes><Route path="/" element={<HomePage />} /><Route path="/saved" element={<SavedPage />} /><Route path="/explore" element={<Explore />} /><Route path="/locations" element={<LocationsPage />} /><Route path="/experiences" element={<Experiences />} /><Route path="/travel-desk" element={<TravelDesk />} /><Route path="/about" element={<About />} /><Route path="/guides" element={<Guides />} /><Route path="/guides/:slug" element={<GuideDetails />} /><Route path="/destinations/:id" element={<DestinationDetailsRoute />} /><Route path="/admin/login" element={<AdminLogin />} /><Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} /><Route path="/admin/destinations" element={<ProtectedRoute><AdminDestinations /></ProtectedRoute>} /><Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} /><Route path="/login" element={<UserAccess />} /><Route path="/register" element={<UserAccess />} /><Route path="/account" element={<UserAccess />} /><Route path="*" element={<LegacySectionRedirect />} /></Routes>;
}
