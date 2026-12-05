import type { ReactNode } from "react";
import { Activity, BarChart3, BookOpen, CircleHelp, Clock3, Dumbbell, House, LogOut, Plus } from "lucide-react";
import type { Page } from "../types";

const navigation: { id: Page; label: string; icon: typeof House }[] = [
  { id: "home", label: "Accueil", icon: House },
  { id: "workout", label: "Entraînement", icon: Dumbbell },
  { id: "history", label: "Historique", icon: Clock3 },
  { id: "exercises", label: "Exercices", icon: BookOpen },
  { id: "progress", label: "Progression", icon: BarChart3 },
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
  const visibleNavigation = readOnly ? navigation.filter((item) => item.id !== "workout") : navigation;
  const active = visibleNavigation.find((item) => item.id === page);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => onNavigate("home")} aria-label="Repère, accueil">
          <span className="brand-mark"><Activity size={21} strokeWidth={2.7} /></span>
          <span>repère<span className="brand-period">.</span></span>
        </button>
        <div className="side-caption">MENU</div>
        <nav className="side-nav" aria-label="Navigation principale">
          {visibleNavigation.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>{id === "workout" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-quote"><span>LA RÉGULARITÉ</span><br />fait la différence.</div>
        <div className="profile-row">
          <div className="avatar">S</div>
          <div className="profile-copy"><strong>Mon espace</strong><small>{cloudLabel}</small></div>
          {onLogout && <button className="icon-button" title="Se déconnecter" onClick={onLogout}><LogOut size={16} /></button>}
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>REPÈRE</span><span className="crumb-slash">/</span><strong>{active?.label}</strong></div>
          <div className="topbar-actions">
            <span className="sync-status"><span className={`status-dot ${cloudLabel === "Synchronisé" ? "is-cloud" : ""}`} />{cloudLabel}</span>
            {onLogout && <button className="icon-button mobile-logout" title="Se déconnecter" onClick={onLogout}><LogOut size={15}/></button>}
            {onStart && <button className="button button-primary top-start" onClick={onStart}><Plus size={17} /> {startLabel}</button>}
          </div>
        </header>
        <div className="page-content">{children}</div>
        <footer className="page-footer"><span>REPÈRE · SUIVI SPORTIF</span><span><CircleHelp size={13} /> Tes données, ton rythme.</span></footer>
      </main>
      <nav className="mobile-nav" aria-label="Navigation mobile">
        {visibleNavigation.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`mobile-nav-item ${page === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
            <Icon size={19} strokeWidth={1.9} /><span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
