import { AlertCircle, Check, X } from "lucide-react";

export default function Toast({ message, kind = "success", onClose }: { message: string; kind?: "success" | "error"; onClose: () => void }) {
  return <div className={`toast toast-${kind}`} role="status">
    {kind === "success" ? <Check size={17} /> : <AlertCircle size={17} />}
    <span>{message}</span><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={15} /></button>
  </div>;
}
