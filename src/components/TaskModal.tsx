import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import type { Todo } from "../types/todo";
import { useTodos } from "../context/TodosContext";
import { ComboBoxInput } from "./ComboBoxInput";
import { todayDateInputValue } from "../lib/utils";

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 1000;
const LABEL_MAX_LENGTH = 60;

interface TaskModalProps {
  open: boolean;
  todo: Todo | null; // null = create mode, a value = edit mode
  onClose: () => void;
}

export function TaskModal({ open, todo, onClose }: TaskModalProps) {
  const { addTodo, editTodo, mutating, error, clearError, filters } = useTodos();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [project, setProject] = useState("");
  const [team, setTeam] = useState("");
  const [startDate, setStartDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const isEditing = Boolean(todo);

  useEffect(() => {
    if (open) {
      setTitle(todo?.title ?? "");
      setDescription(todo?.description ?? "");
      setProject(todo?.project ?? "");
      setTeam(todo?.team ?? "");
      // Default the start date to today for new tasks so the field isn't
      // blank by default; the deadline is left empty to force an explicit
      // choice, per the "required" requirement.
      setStartDate(todo?.startDate ?? todayDateInputValue());
      setDeadline(todo?.deadline ?? "");
      setLocalError(null);
      clearError();
      // Focus the title field as soon as the modal opens, for fast keyboard entry.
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
      setLocalError("Title is required and cannot be empty.");
      return;
    }
    if (trimmedTitle.length > TITLE_MAX_LENGTH) {
      setLocalError(`Title must not exceed ${TITLE_MAX_LENGTH} characters.`);
      return;
    }
    if (description.length > DESCRIPTION_MAX_LENGTH) {
      setLocalError(`Description must not exceed ${DESCRIPTION_MAX_LENGTH} characters.`);
      return;
    }
    if (project.trim().length > LABEL_MAX_LENGTH) {
      setLocalError(`Project must not exceed ${LABEL_MAX_LENGTH} characters.`);
      return;
    }
    if (team.trim().length > LABEL_MAX_LENGTH) {
      setLocalError(`Team must not exceed ${LABEL_MAX_LENGTH} characters.`);
      return;
    }
    if (!startDate) {
      setLocalError("Start date is required.");
      return;
    }
    if (!deadline) {
      setLocalError("Deadline is required.");
      return;
    }
    if (deadline < startDate) {
      setLocalError("Deadline cannot be earlier than the start date.");
      return;
    }

    const payload = {
      title: trimmedTitle,
      description,
      project: project.trim(),
      team: team.trim(),
      startDate,
      deadline,
    };

    const success = isEditing && todo ? await editTodo(todo.id, payload) : await addTodo(payload);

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
            {isEditing ? "Edit task" : "Add new task"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto px-5 py-4">
          <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
            Title <span className="text-[var(--color-danger)]">*</span>
          </label>
          <input
            ref={titleRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={TITLE_MAX_LENGTH}
            required
            placeholder="e.g. Finish the weekly report"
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

          <div className="mt-3.5 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                Start date <span className="text-[var(--color-danger)]">*</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                Deadline <span className="text-[var(--color-danger)]">*</span>
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                min={startDate || undefined}
                required
                className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                Project
              </label>
              <ComboBoxInput
                value={project}
                onChange={setProject}
                options={filters.projects}
                maxLength={LABEL_MAX_LENGTH}
                placeholder="Select or create..."
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                Team
              </label>
              <ComboBoxInput
                value={team}
                onChange={setTeam}
                options={filters.teams}
                maxLength={LABEL_MAX_LENGTH}
                placeholder="Select or create..."
              />
            </div>
          </div>

          {displayError && (
            <p className="mt-3 rounded-md bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">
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
              {isEditing ? "Save changes" : "Add task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}