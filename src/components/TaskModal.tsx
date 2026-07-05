import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import type { Todo } from "../types/todo";
import { useTodos } from "../context/TodosContext";

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 1000;

interface TaskModalProps {
  open: boolean;
  todo: Todo | null; // null = create new, otherwise = edit
  onClose: () => void;
}

export function TaskModal({ open, todo, onClose }: TaskModalProps) {
  const { addTodo, editTodo, mutating, error, clearError } = useTodos();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const isEditing = Boolean(todo);

  useEffect(() => {
    if (open) {
      setTitle(todo?.title ?? "");
      setDescription(todo?.description ?? "");
      setLocalError(null);
      clearError();
      // Focus the title field as soon as the modal opens, for quick keyboard entry.
      setTimeout(() => titleRef.current?.focus(), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, todo]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setLocalError("Task title is required and cannot be empty.");
      return;
    }
    if (trimmedTitle.length > TITLE_MAX_LENGTH) {
      setLocalError(`Task title cannot exceed ${TITLE_MAX_LENGTH} characters.`);
      return;
    }
    if (description.length > DESCRIPTION_MAX_LENGTH) {
      setLocalError(`Description cannot exceed ${DESCRIPTION_MAX_LENGTH} characters.`);
      return;
    }

    const success =
      isEditing && todo
        ? await editTodo(todo.id, { title: trimmedTitle, description })
        : await addTodo({ title: trimmedTitle, description });

    if (success) onClose();
  }

  const displayError = localError ?? error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        className="w-full max-w-md rounded-xl border border-[var(--color-border)] bg-[var(--color-elevated)] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
          <h2 id="task-modal-title" className="text-sm font-semibold text-[var(--color-text-primary)]">
            {isEditing ? "Edit Task" : "Add New Task"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4">
          <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
            Task Title <span className="text-[var(--color-danger)]">*</span>
          </label>
          <input
            ref={titleRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={TITLE_MAX_LENGTH}
            placeholder="e.g. Finish weekly report"
            className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent)]"
          />

          <label className="mb-1.5 mt-3.5 block text-xs font-medium text-[var(--color-text-secondary)]">
            Description (optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={3}
            placeholder="Add details for this task..."
            className="w-full resize-none rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent)]"
          />
          <p className="mt-1 text-right text-[11px] text-[var(--color-text-tertiary)]">
            {description.length}/{DESCRIPTION_MAX_LENGTH}
          </p>

          {displayError && (
            <p className="mt-1 rounded-md bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">
              {displayError}
            </p>
          )}

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3.5 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutating}
              className="flex items-center gap-1.5 rounded-md bg-[var(--color-accent)] px-3.5 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
            >
              {mutating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isEditing ? "Save Changes" : "Add Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
