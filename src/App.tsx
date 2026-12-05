import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { ArrowRight, Cloud, Dumbbell, Mail, ShieldCheck } from "lucide-react";
import AppShell from "./components/AppShell";
import Toast from "./components/Toast";
import Dashboard from "./pages/Dashboard";
import LabO from "./pages/LabO";
import WorkoutTracker from "./pages/WorkoutTracker";
import History from "./pages/History";
import Datarium from "./pages/Datarium";
import Evolution from "./pages/Evolution";
import { loadLocalDailyLogs, loadLocalDraft, loadLocalExercises, loadLocalWorkouts, saveLocalDailyLogs, saveLocalDraft, saveLocalExercises, saveLocalWorkouts } from "./data/local";
import { deleteCloudWorkout, loadCloudData, saveCloudWorkout, supabase } from "./data/cloud";
import { createWorkoutFromPlan, type PlannedSession } from "./data/trainingBlock";
import { calculateXp } from "./lib/aquarium";
import { formatDate } from "./lib/format";
import type { DailyLog, Exercise, Page, Workout } from "./types";

type CloudStatus = "local" | "loading" | "signedOut" | "ready";
type ToastState = { message: string; kind: "success" | "error" } | null;

function newWorkout(): Workout {
  return { id: crypto.randomUUID(), title: `Séance du ${formatDate(new Date().toISOString(), { day: "numeric", month: "short" })}`, startedAt: new Date().toISOString(), notes: "", exercises: [] };
}

function hasDraftProgress(workout: Workout | null) {
  if (!workout) return false;
  return workout.exercises.length > 0 || Boolean(workout.notes?.trim()) || !/^Séance du\s/i.test(workout.title.trim());
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [workouts, setWorkouts] = useState<Workout[]>(loadLocalWorkouts);
  const [exercises, setExercises] = useState<Exercise[]>(loadLocalExercises);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>(loadLocalDailyLogs);
  const [draft, setDraft] = useState<Workout | null>(loadLocalDraft);
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(supabase ? "loading" : "local");
  const [cloudUser, setCloudUser] = useState<{ id: string; email: string } | null>(null);
  const [cloudRole, setCloudRole] = useState<"athlete" | "viewer">("athlete");
  const [localScope, setLocalScope] = useState("local");
  const [toast, setToast] = useState<ToastState>(null);
  const [email, setEmail] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let syncVersion = 0;
    const sync = async (session: Session | null) => {
      const currentVersion = ++syncVersion;
      if (!session) {
        setCloudUser(null); setCloudRole("athlete"); setLocalScope("local");
        setWorkouts(loadLocalWorkouts("local")); setExercises(loadLocalExercises("local")); setDailyLogs(loadLocalDailyLogs("local")); setDraft(loadLocalDraft("local"));
        setCloudStatus("signedOut"); return;
      }
      setCloudUser({ id: session.user.id, email: session.user.email ?? "Compte connecté" }); setCloudRole("viewer"); setCloudStatus("loading");
      setLocalScope(session.user.id);
      setWorkouts(loadLocalWorkouts(session.user.id)); setExercises(loadLocalExercises(session.user.id)); setDailyLogs(loadLocalDailyLogs(session.user.id)); setDraft(loadLocalDraft(session.user.id));
      try {
        const data = await loadCloudData();
        if (!active || currentVersion !== syncVersion) return;
        setExercises(data.exercises); setWorkouts(data.workouts); setCloudRole(data.role);
        if (data.role === "viewer") setDraft(null);
        saveLocalExercises(data.exercises, session.user.id); saveLocalWorkouts(data.workouts, session.user.id);
        setCloudStatus("ready");
      } catch (error) {
        if (!active || currentVersion !== syncVersion) return;
        setCloudStatus("ready");
        setToast({ kind: "error", message: `Lecture Supabase impossible : ${error instanceof Error ? error.message : "erreur inconnue"}` });
      }
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => { if (active) void sync(session); }, 0);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) { setCloudStatus("signedOut"); setAuthMessage(error.message); return; }
      void sync(data.session);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || cloudStatus !== "ready" || !cloudUser) return;
    let active = true;
    const refresh = async () => {
      try {
        const data = await loadCloudData();
        if (!active) return;
        setExercises(data.exercises); setWorkouts(data.workouts); setCloudRole(data.role);
      } catch { /* conserve la copie locale déjà affichée */ }
    };
    const channel = client.channel(`repere-${cloudUser.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "workouts" }, () => { void refresh(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "exercises" }, () => { void refresh(); })
      .subscribe();
    return () => { active = false; void client.removeChannel(channel); };
  }, [cloudStatus, cloudUser]);

  useEffect(() => { try { saveLocalWorkouts(workouts, localScope); } catch { setToast({ kind: "error", message: "Espace local saturé : libère du stockage dans ton navigateur." }); } }, [workouts, localScope]);
  useEffect(() => { try { saveLocalExercises(exercises, localScope); } catch { setToast({ kind: "error", message: "Impossible d’enregistrer la bibliothèque sur cet appareil." }); } }, [exercises, localScope]);
  useEffect(() => { try { saveLocalDailyLogs(dailyLogs, localScope); } catch { setToast({ kind: "error", message: "Les relevés du Datarium n’ont pas pu être sauvegardés." }); } }, [dailyLogs, localScope]);
  useEffect(() => { try { saveLocalDraft(draft, localScope); } catch { setToast({ kind: "error", message: "Le brouillon n’a pas pu être sauvegardé." }); } }, [draft, localScope]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(timer); }, [toast]);
  const readOnly = Boolean(supabase && cloudStatus === "ready" && cloudRole === "viewer");
  useEffect(() => { if (readOnly && page === "workout") setPage("home"); }, [readOnly, page]);

  const startWorkout = () => { setDraft((current) => hasDraftProgress(current) ? current : newWorkout()); setPage("workout"); };
  const startPlannedWorkout = (session: PlannedSession) => {
    if (hasDraftProgress(draft)) {
      setPage("workout");
      setToast({ kind: "error", message: "Reprends ou termine ta séance en cours avant d’en démarrer une autre." });
      return;
    }
    setDraft(createWorkoutFromPlan(session)); setPage("workout");
  };
  const finishWorkout = (value: Workout) => {
    const existing = workouts.find((item) => item.id === value.id);
    const completed = {
      ...value,
      title: value.title.trim() || "Séance sans titre",
      endedAt: existing?.endedAt ?? new Date().toISOString(),
      exercises: value.exercises.map((exercise) => ({
        ...exercise,
        sets: exercise.sets.filter((set) => set.completed !== false).map(({ completed: _completed, ...set }) => set),
      })).filter((exercise) => exercise.sets.length > 0),
    };
    setWorkouts((current) => current.some((item) => item.id === completed.id) ? current.map((item) => item.id === completed.id ? completed : item) : [completed, ...current]);
    setDraft(null); setPage("history"); setToast({ kind: "success", message: existing ? "Séance mise à jour." : "Séance enregistrée." });
    if (supabase && cloudUser) void saveCloudWorkout(completed).catch((error: unknown) => setToast({ kind: "error", message: `Enregistrée sur cet appareil, mais pas synchronisée : ${error instanceof Error ? error.message : "erreur Supabase"}` }));
  };
  const saveDailyLog = (value: DailyLog) => {
    setDailyLogs((current) => [...current.filter((item) => item.date !== value.date), value].sort((a, b) => a.date.localeCompare(b.date)));
    setToast({ kind: "success", message: "Relevé Datarium enregistré sur cet appareil." });
  };
  const removeWorkout = (value: Workout) => {
    if (!window.confirm(`Supprimer définitivement la séance « ${value.title} » ?`)) return;
    setWorkouts((current) => current.filter((item) => item.id !== value.id)); setToast({ kind: "success", message: "Séance supprimée." });
    if (supabase && cloudUser) void deleteCloudWorkout(value.id).catch((error: unknown) => setToast({ kind: "error", message: `Suppression non synchronisée : ${error instanceof Error ? error.message : "erreur Supabase"}` }));
  };
  const editWorkout = (value: Workout) => { setDraft(value); setPage("workout"); };
  const sendMagicLink = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !email.trim()) return;
    setAuthBusy(true); setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.href.split("#")[0] } });
      setAuthMessage(error ? error.message : "Lien envoyé. Consulte ta boîte mail pour te connecter.");
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Le lien n’a pas pu être envoyé.");
    } finally { setAuthBusy(false); }
  };
  const logout = async () => {
    if (!supabase) return;
    try { const { error } = await supabase.auth.signOut(); if (error) throw error; setPage("home"); }
    catch (error) { setToast({ kind: "error", message: `Déconnexion impossible : ${error instanceof Error ? error.message : "erreur Supabase"}` }); }
  };
  const xp = calculateXp(workouts, dailyLogs);

  if (supabase && (cloudStatus === "loading" || cloudStatus === "signedOut")) {
    return <div className="auth-screen"><div className="auth-brand"><img src="./images/blub-app-icon.png" alt="" className="brand-app-icon" /></div><section className="auth-card">
      <div className="auth-icon">{cloudStatus === "loading" ? <Cloud size={21}/> : <ShieldCheck size={21}/>}</div>
      {cloudStatus === "loading" ? <><div className="eyebrow">ESPACE PRIVÉ</div><h1>Connexion à ton aquarium…</h1><p>Vérification de la session et chargement des données.</p><div className="auth-loader"/></> : <><div className="eyebrow">ACCÈS PRIVÉ</div><h1>Retrouve ton aquarium.</h1><p>Entre l’adresse liée à ton espace pour recevoir un lien de connexion sécurisé.</p><form className="auth-form" onSubmit={sendMagicLink}><label htmlFor="auth-email">Adresse e-mail</label><div className="auth-email"><Mail size={17}/><input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="toi@exemple.fr"/></div><button className="button button-primary" disabled={authBusy}>{authBusy ? "Envoi en cours…" : "Recevoir mon lien"}<ArrowRight size={16}/></button></form>{authMessage && <div className={`auth-message ${authMessage.includes("envoyé") ? "" : "auth-error"}`} role="status">{authMessage}</div>}<div className="auth-security"><ShieldCheck size={15}/><span>Seules les personnes authentifiées peuvent consulter les données.</span></div></>}
    </section><div className="auth-foot">SUIVI SPORTIF · SIMPLE ET PERSONNEL</div></div>;
  }

  const cloudLabel = !supabase ? "Sur cet appareil" : readOnly ? "Lecture seule" : cloudStatus === "ready" ? "Synchronisé" : "Connexion locale";
  return <AppShell page={page} onNavigate={setPage} onStart={readOnly ? undefined : startWorkout} startLabel={hasDraftProgress(draft) ? "Reprendre la séance" : "Nouvelle séance"} readOnly={readOnly} cloudLabel={cloudLabel} onLogout={supabase && cloudUser ? logout : undefined}>
    {page === "home" && <Dashboard workouts={workouts} onStart={readOnly ? undefined : startWorkout} onNavigate={setPage} hasDraft={!readOnly && hasDraftProgress(draft)} dailyLogs={dailyLogs} xp={xp} levelScope={cloudUser?.id ?? localScope}/>}
    {page === "lab" && <LabO hasDraft={!readOnly && hasDraftProgress(draft)} draftTitle={draft?.title} onStart={startPlannedWorkout} onResume={() => setPage("workout")}/>}
    {page === "workout" && !readOnly && draft && <WorkoutTracker draft={draft} exercises={exercises} workouts={workouts} onChange={setDraft} onSave={finishWorkout} onCancel={() => setPage("lab")}/>}
    {page === "workout" && !readOnly && !draft && <div className="empty-state"><div className="empty-plus"><Dumbbell size={19}/></div><strong>Prêt à t’entraîner ?</strong><span>Crée une séance et note tes performances en direct.</span><button className="button button-primary" onClick={startWorkout}><Dumbbell size={15}/> Démarrer une séance</button></div>}
    {page === "history" && <History workouts={workouts} onEdit={readOnly ? undefined : editWorkout} onDelete={readOnly ? undefined : removeWorkout}/>}
    {page === "datarium" && <Datarium logs={dailyLogs} onSave={saveDailyLog} readOnly={readOnly}/>}
    {page === "progress" && <Evolution workouts={workouts} exercises={exercises} level={xp.level} totalXp={xp.totalXp}/>}
    {toast && <Toast message={toast.message} kind={toast.kind} onClose={() => setToast(null)}/>}
  </AppShell>;
}
