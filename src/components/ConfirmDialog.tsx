import { AlertTriangle, Loader2 } from "lucide-react";
import type { Todo } from "../types/todo";
import { useTodos } from "../context/TodosContext";
import { truncate } from "../lib/utils";

interface ConfirmDialogProps {
  todo: Todo | null;
  onClose: () => void;
}

export function ConfirmDialog({ todo, onClose }: ConfirmDialogProps) {
  const { removeTodo, mutating } = useTodos();

  if (!todo) return null;
  const target = todo;

  async function handleConfirm() {
    const success = await removeTodo(target.id);
    if (success) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-elevated)] p-5 shadow-2xl"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-danger-soft)]">
            <AlertTriangle className="h-4.5 w-4.5 text-[var(--color-danger)]" />
          </div>
          <div>
            <h2 id="confirm-dialog-title" className="text-sm font-semibold text-[var(--color-text-primary)]">
              Delete this task?
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              "{truncate(todo.title, 60)}" will be permanently deleted. This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-md px-3.5 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={mutating}
            className="flex items-center gap-1.5 rounded-md bg-[var(--color-danger)] px-3.5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            {mutating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Delete Task
          </button>
        </div>
      </div>
    </div>
  );
}
