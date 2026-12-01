import { Heart, Menu, Moon, Sun, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import UserAccountLink from "./UserAccountLink";
import BrandMark from "./BrandMark";

const THEME_KEY = "serendib-theme";

export default function Header() {
  const [isDark, setIsDark] = useState(() => localStorage.getItem(THEME_KEY) === "dark");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  }, [isDark]);

  return <header className="site-header">
    <Link className="brand" to="/" aria-label="Ceylon Trail home"><BrandMark className="brand-mark" /><span><strong>CEYLON TRAIL</strong><small>THE ISLAND, WELL FOUND</small></span></Link>
    <button className="icon-button mobile-nav-toggle" type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen((current) => !current)}>{menuOpen ? <X size={19} /> : <Menu size={19} />}</button>
    <nav id="main-navigation" className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Main navigation" onClick={() => setMenuOpen(false)}><NavLink to="/">Home</NavLink><NavLink to="/explore">Explore</NavLink><NavLink to="/trips">My trips</NavLink><NavLink to="/locations">Locations</NavLink><NavLink to="/experiences">Experiences</NavLink><NavLink to="/travel-desk">Travel desk</NavLink><NavLink to="/guides">Field notes</NavLink><NavLink to="/about">About</NavLink><NavLink to="/saved" className="saved-link"><Heart size={16} />Saved</NavLink></nav>
    <div className="header-actions"><UserAccountLink /><button className="icon-button theme-toggle" type="button" aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={isDark} onClick={() => setIsDark((current) => !current)}>{isDark ? <Sun size={16} /> : <Moon size={16} />}</button></div>
  </header>;
}
