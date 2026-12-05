import type { ReactNode } from "react";
import { CircleHelp, Clock3, LogOut, Plus } from "lucide-react";
import type { Page } from "../types";
import Blub from "./Blub";

const navigation: { id: Page; label: string; image?: string; icon?: typeof Clock3 }[] = [
  { id: "home", label: "AquaHUB", image: "./images/aqua-hub.png" },
  { id: "workout", label: "Le Lab'O", image: "./images/lab-o.png" },
  { id: "history", label: "Historique", icon: Clock3 },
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
  level: number;
};

export default function AppShell({ page, onNavigate, onStart, startLabel, children, cloudLabel, readOnly, onLogout, level }: Props) {
  const visibleNavigation = readOnly ? navigation.filter((item) => item.id !== "workout") : navigation;
  const active = visibleNavigation.find((item) => item.id === page);
  return (
    <div className="app-shell">
      <div className="aquarium-bubbles" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>
      <aside className="sidebar">
        <button className="brand" onClick={() => onNavigate("home")} aria-label="Blub.exe, AquaHUB">
          <span className="brand-mark"><Blub size={35} className="brand-fish" /></span>
          <span className="brand-word">BLUB<span className="brand-period">.EXE</span></span>
        </button>
        <div className="side-caption">AQUARIUM SPORTIF</div>
        <nav className="side-nav" aria-label="Navigation principale">
          {visibleNavigation.map(({ id, label, image, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
              {image ? <img src={image} alt="" className={`nav-icon ${id === "home" ? "nav-icon-hub" : ""}`} /> : Icon && <Icon size={20} strokeWidth={1.9} />}<span>{label}</span>{id === "workout" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-quote"><Blub size={44} className="sidebar-fish" level={level} /><span>LE PETIT COACH</span><br />On nage vers tes objectifs.</div>
        <div className="profile-row">
          <div className="avatar"><Blub size={31} level={level} /></div>
          <div className="profile-copy"><strong>Mon aquarium</strong><small>{cloudLabel}</small></div>
          {onLogout && <button className="icon-button" title="Se déconnecter" onClick={onLogout}><LogOut size={16} /></button>}
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>BLUB.EXE</span><span className="crumb-slash">/</span><strong>{active?.label}</strong></div>
          <div className="topbar-actions">
            <span className="sync-status"><span className={`status-dot ${cloudLabel === "Synchronisé" ? "is-cloud" : ""}`} />{cloudLabel}</span>
            {onLogout && <button className="icon-button mobile-logout" title="Se déconnecter" onClick={onLogout}><LogOut size={15}/></button>}
            {onStart && <button className="button button-primary top-start" onClick={onStart}><Plus size={17} /> {startLabel}</button>}
          </div>
        </header>
        <div className="page-content">{children}</div>
        <footer className="page-footer"><span>BLUB.EXE · AQUARIUM SPORTIF</span><span><CircleHelp size={13} /> Tes données, ton rythme.</span></footer>
      </main>
      <nav className="mobile-nav" aria-label="Navigation mobile">
        {visibleNavigation.map(({ id, label, image, icon: Icon }) => (
          <button key={id} className={`mobile-nav-item ${page === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
            {image ? <img src={image} alt="" className={`nav-icon ${id === "home" ? "nav-icon-hub" : ""}`} /> : Icon && <Icon size={20} strokeWidth={1.9} />}<span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
