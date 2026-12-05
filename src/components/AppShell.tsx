import type { ReactNode } from "react";
import { CircleHelp, LogOut, Plus } from "lucide-react";
import type { Page } from "../types";

const navigation: { id: Page; label: string; image: string }[] = [
  { id: "home", label: "AquaHUB", image: "./images/aqua-hub.png" },
  { id: "lab", label: "Le Lab'O", image: "./images/lab-o.png" },
  { id: "history", label: "Carnet du Lab'O", image: "./images/carnet-labo.png" },
  { id: "datarium", label: "Datarium", image: "./images/datarium.png" },
  { id: "progress", label: "EvoLution", image: "./images/evolution.png" },
];

type Props = {
  page: Page;
  onNavigate: (page: Page) => void;
  onStart?: () => void;
  startLabel: string;
  children: ReactNode;
  cloudLabel: string;
  readOnly: boolean;
  onLogout?: () => void;
};

export default function AppShell({ page, onNavigate, onStart, startLabel, children, cloudLabel, readOnly, onLogout }: Props) {
  const visibleNavigation = readOnly ? navigation.filter((item) => item.id !== "lab") : navigation;
  const active = visibleNavigation.find((item) => item.id === page || (item.id === "lab" && page === "workout"));
  const activeId = active?.id;
  return (
    <div className="app-shell">
      <div className="aquarium-bubbles" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>
      <aside className="sidebar">
        <button className="brand" onClick={() => onNavigate("home")} aria-label="Aller à AquaHUB">
          <img src="./images/blub-app-icon.png" alt="" className="brand-app-icon" />
        </button>
        <div className="side-caption">AQUARIUM SPORTIF</div>
        <nav className="side-nav" aria-label="Navigation principale">
          {visibleNavigation.map(({ id, label, image }) => (
            <button key={id} className={`nav-item ${activeId === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
              <img src={image} alt="" className="nav-icon" /><span>{label}</span>{id === "lab" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><strong>{active?.label ?? "Séance"}</strong></div>
          <div className="topbar-actions">
            <span className="sync-status"><span className={`status-dot ${cloudLabel === "Synchronisé" ? "is-cloud" : ""}`} />{cloudLabel}</span>
            {onLogout && <button className="icon-button topbar-logout" title="Se déconnecter" onClick={onLogout}><LogOut size={15}/></button>}
            {onStart && <button className="button button-primary top-start" onClick={onStart}><Plus size={17} /> {startLabel}</button>}
          </div>
        </header>
        <div className="page-content">{children}</div>
        <footer className="page-footer"><span>BLUB.EXE · AQUARIUM SPORTIF</span><span><CircleHelp size={13} /> Tes données, ton rythme.</span></footer>
      </main>
      <nav className="mobile-nav" aria-label="Navigation mobile">
        {visibleNavigation.map(({ id, label, image }) => (
          <button key={id} className={`mobile-nav-item ${activeId === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
            <img src={image} alt="" className="nav-icon" /><span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
