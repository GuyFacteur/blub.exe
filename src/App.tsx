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
import FamilyData from "./pages/FamilyData";
import { loadLocalDailyLogs, loadLocalDraft, loadLocalExercises, loadLocalWorkouts, saveLocalDailyLogs, saveLocalDraft, saveLocalExercises, saveLocalWorkouts } from "./data/local";
import { deleteCloudWorkout, loadCloudData, loadSharedProfiles, mergeLocalDataIntoCloud, saveCloudDailyLog, saveCloudWorkout, supabase, type SharedProfile } from "./data/cloud";
import { createWorkoutFromPlan, type PlannedSession } from "./data/trainingBlock";
import { calculateXp } from "./lib/aquarium";
import { formatDate } from "./lib/format";
import type { DailyLog, Exercise, Page, Workout } from "./types";

type CloudStatus = "local" | "loading" | "signedOut" | "ready" | "error";
type ToastState = { message: string; kind: "success" | "error" } | null;

function localSnapshot(scope: string) {
  const workouts = new Map<string, Workout>();
  [...loadLocalWorkouts("local"), ...loadLocalWorkouts(scope)].forEach((workout) => workouts.set(workout.id, workout));
  const exercises = new Map<string, Exercise>();
  [...loadLocalExercises("local"), ...loadLocalExercises(scope)].forEach((exercise) => exercises.set(exercise.name, exercise));
  const dailyLogs = new Map<string, DailyLog>();
  [...loadLocalDailyLogs("local"), ...loadLocalDailyLogs(scope)].forEach((log) => dailyLogs.set(log.date, log));
  return {
    workouts: [...workouts.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    exercises: [...exercises.values()],
    dailyLogs: [...dailyLogs.values()].sort((a, b) => a.date.localeCompare(b.date)),
    draft: loadLocalDraft(scope) ?? loadLocalDraft("local"),
  };
}

function newWorkout(): Workout {
  return { id: crypto.randomUUID(), title: `Séance du ${formatDate(new Date().toISOString(), { day: "numeric", month: "short" })}`, startedAt: new Date().toISOString(), notes: "", exercises: [] };
}

function hasDraftProgress(workout: Workout | null) {
  // Creating a workout starts a resumable session, even before its first set is entered.
  return workout !== null;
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
  const [sharedProfiles, setSharedProfiles] = useState<SharedProfile[]>([]);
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
        setPage("home"); setSharedProfiles([]);
        setCloudUser(null); setCloudRole("athlete"); setLocalScope("local");
        setWorkouts(loadLocalWorkouts("local")); setExercises(loadLocalExercises("local")); setDailyLogs(loadLocalDailyLogs("local")); setDraft(loadLocalDraft("local"));
        setCloudStatus("signedOut"); return;
      }
      setPage("home"); setSharedProfiles([]);
      setCloudUser({ id: session.user.id, email: session.user.email ?? "Compte connecté" }); setCloudRole("athlete"); setCloudStatus("loading");
      setLocalScope(session.user.id);
      const local = localSnapshot(session.user.id);
      setWorkouts(local.workouts); setExercises(local.exercises); setDailyLogs(local.dailyLogs); setDraft(local.draft);
      try {
        const [cloud, shared] = await Promise.all([loadCloudData(), loadSharedProfiles()]);
        const data = await mergeLocalDataIntoCloud(local, cloud);
        if (!active || currentVersion !== syncVersion) return;
        setSharedProfiles(shared);
        setExercises(data.exercises); setWorkouts(data.workouts); setDailyLogs(data.dailyLogs); setCloudRole(data.role);
        if (data.role === "viewer") setDraft(null);
        saveLocalExercises(data.exercises, session.user.id); saveLocalWorkouts(data.workouts, session.user.id); saveLocalDailyLogs(data.dailyLogs, session.user.id);
        setCloudStatus("ready");
      } catch (error) {
        if (!active || currentVersion !== syncVersion) return;
        setCloudStatus("error");
        setToast({ kind: "error", message: `Synchronisation Supabase impossible : ${error instanceof Error ? error.message : "erreur inconnue"}. Ta copie locale est conservée.` });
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
        setExercises(data.exercises); setWorkouts(data.workouts); setDailyLogs(data.dailyLogs); setCloudRole(data.role);
        saveLocalExercises(data.exercises, cloudUser.id); saveLocalWorkouts(data.workouts, cloudUser.id); saveLocalDailyLogs(data.dailyLogs, cloudUser.id);
      } catch { /* conserve la copie locale déjà affichée */ }
    };
    const channel = client.channel(`repere-${cloudUser.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "workouts" }, () => { void refresh(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "exercises" }, () => { void refresh(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "daily_logs" }, () => { void refresh(); })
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
  useEffect(() => { if (!sharedProfiles.length && page === "family") setPage("home"); }, [sharedProfiles, page]);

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
    if (supabase && cloudUser && cloudRole === "athlete") {
      setToast({ kind: "success", message: "Relevé enregistré, synchronisation en cours…" });
      void saveCloudDailyLog(value)
        .then(() => setToast({ kind: "success", message: "Relevé Datarium synchronisé." }))
        .catch((error: unknown) => setToast({ kind: "error", message: `Relevé gardé sur cet appareil, mais non synchronisé : ${error instanceof Error ? error.message : "erreur Supabase"}` }));
    } else {
      setToast({ kind: "success", message: "Relevé Datarium enregistré sur cet appareil." });
    }
  };
  const removeWorkout = (value: Workout) => {
    if (!window.confirm(`Supprimer définitivement la séance « ${value.title} » ?`)) return;
    setWorkouts((current) => current.filter((item) => item.id !== value.id)); setToast({ kind: "success", message: "Séance supprimée." });
    if (supabase && cloudUser) void deleteCloudWorkout(value.id).catch((error: unknown) => setToast({ kind: "error", message: `Suppression non synchronisée : ${error instanceof Error ? error.message : "erreur Supabase"}` }));
  };
  const editWorkout = (value: Workout) => { setDraft(value); setPage("workout"); };
  const formatAuthError = (message: string) => {
    if (message.toLowerCase().includes("email rate limit exceeded")) {
      return "La limite d’envoi des e-mails de Supabase est atteinte. Aucun nouveau lien ne peut partir pour le moment. Configure un service d’envoi e-mail ou réessaie plus tard.";
    }
    return message;
  };
  const sendMagicLink = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !email.trim()) return;
    setAuthBusy(true); setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
      });
      setAuthMessage(error ? formatAuthError(error.message) : "Lien envoyé. Consulte ta boîte mail pour te connecter.");
    } catch (error) {
      setAuthMessage(error instanceof Error ? formatAuthError(error.message) : "Le lien n’a pas pu être envoyé.");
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

  const cloudLabel = !supabase ? "Sur cet appareil" : readOnly ? "Lecture seule" : cloudStatus === "ready" ? "Synchronisé" : cloudStatus === "error" ? "À synchroniser" : "Connexion locale";
  return <AppShell page={page} onNavigate={setPage} onStart={readOnly ? undefined : startWorkout} startLabel={hasDraftProgress(draft) ? "Reprendre la séance" : "Nouvelle séance"} readOnly={readOnly} showFamily={sharedProfiles.length > 0} cloudLabel={cloudLabel} onLogout={supabase && cloudUser ? logout : undefined}>
    {page === "home" && <Dashboard workouts={workouts} onStart={readOnly ? undefined : startWorkout} onNavigate={setPage} hasDraft={!readOnly && hasDraftProgress(draft)} draftTitle={draft?.title} draftStartedAt={draft && !draft.endedAt ? draft.startedAt : undefined} dailyLogs={dailyLogs} xp={xp} levelScope={cloudUser?.id ?? localScope}/>}
    {page === "lab" && <LabO hasDraft={!readOnly && hasDraftProgress(draft)} draftTitle={draft?.title} onStart={startPlannedWorkout} onResume={() => setPage("workout")}/>}
    {page === "workout" && !readOnly && draft && <WorkoutTracker draft={draft} exercises={exercises} workouts={workouts} onChange={setDraft} onSave={finishWorkout} onCancel={() => setPage("lab")}/>}
    {page === "workout" && !readOnly && !draft && <div className="empty-state"><div className="empty-plus"><Dumbbell size={19}/></div><strong>Prêt à t’entraîner ?</strong><span>Crée une séance et note tes performances en direct.</span><button className="button button-primary" onClick={startWorkout}><Dumbbell size={15}/> Démarrer une séance</button></div>}
    {page === "history" && <History workouts={workouts} onEdit={readOnly ? undefined : editWorkout} onDelete={readOnly ? undefined : removeWorkout}/>}
    {page === "datarium" && <Datarium logs={dailyLogs} onSave={saveDailyLog} readOnly={readOnly}/>}
    {page === "progress" && <Evolution workouts={workouts} exercises={exercises} level={xp.level} totalXp={xp.totalXp}/>}
    {page === "family" && sharedProfiles.length > 0 && <FamilyData profiles={sharedProfiles}/>}
    {toast && <Toast message={toast.message} kind={toast.kind} onClose={() => setToast(null)}/>}
  </AppShell>;
}

