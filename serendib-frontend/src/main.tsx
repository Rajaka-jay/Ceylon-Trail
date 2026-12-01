import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./index.css";
import "./visual-polish.css";
import "./user-access.css";
import "./admin-dashboard.css";
import "./mobile-layout.css";
import App from "./App";
import SavedSyncStatus from "./components/SavedSyncStatus";
import "./trips.css";
import ContentBoundary from "./components/ContentBoundary";
import "./content-admin.css";
import "./planner-workspace.css";
import "./hallmark-brand.css";
import "./cinematic.css";
import GlobalSearch from "./components/GlobalSearch";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <button className="hm-skip" onClick={()=>{const main=document.querySelector("main");if(main){main.tabIndex=-1;main.focus();}}}>Skip to content</button>
      <SavedSyncStatus />
      <GlobalSearch />
      <ContentBoundary>{version => <App key={window.location.hash.startsWith("#/admin") ? "admin" : version} />}</ContentBoundary>
    </HashRouter>
  </StrictMode>,
);
