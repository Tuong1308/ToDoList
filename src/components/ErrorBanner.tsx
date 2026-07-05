import { AlertCircle, X } from "lucide-react";
import { useTodos } from "../context/TodosContext";

export function ErrorBanner() {
  const { error, clearError } = useTodos();
  if (!error) return null;

  return (
    <div className="flex items-center gap-2 border-b border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-4 py-2.5 text-sm text-[var(--color-danger)] sm:px-6">
      <AlertCircle className="h-4 w-4 shrink-0" />
      <p className="flex-1">{error}</p>
      <button onClick={clearError} aria-label="Dismiss error message" className="shrink-0 hover:opacity-70">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
