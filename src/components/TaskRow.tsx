import { useState } from "react";
import { Check, Loader2, Pencil, Trash2 } from "lucide-react";
import type { Todo } from "../types/todo";
import { useTodos } from "../context/TodosContext";
import { cx, formatDueLabel, isOverdue, truncate } from "../lib/utils";

interface TaskRowProps {
  todo: Todo;
  onEdit: (todo: Todo) => void;
  onDeleteRequest: (todo: Todo) => void;
}

export function TaskRow({ todo, onEdit, onDeleteRequest }: TaskRowProps) {
  const { toggleTodo } = useTodos();
  const [toggling, setToggling] = useState(false);

  const overdue = !todo.completed && isOverdue(todo.deadline);

  async function handleToggle() {
    setToggling(true);
    await toggleTodo(todo.id);
    setToggling(false);
  }

  return (
    <div className="group flex items-start gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-[var(--color-hover)]">
      <button
        onClick={handleToggle}
        disabled={toggling}
        aria-label={todo.completed ? "Mark as not done" : "Mark as done"}
        className={cx(
          "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors",
          todo.completed
            ? "border-[var(--color-accent)] bg-[var(--color-accent)]"
            : "border-[var(--color-text-tertiary)] hover:border-[var(--color-text-secondary)]"
        )}
      >
        {toggling ? (
          <Loader2 className="h-3 w-3 animate-spin text-white" />
        ) : todo.completed ? (
          <Check className="h-3 w-3 text-white" strokeWidth={3} />
        ) : null}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cx(
            "text-sm font-medium",
            todo.completed
              ? "text-[var(--color-text-tertiary)] line-through"
              : "text-[var(--color-text-primary)]"
          )}
        >
          {todo.title}
        </p>
        {todo.description && (
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {truncate(todo.description, 120)}
          </p>
        )}
        {(todo.deadline || todo.project || todo.team) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {todo.deadline && (
              <span
                className={cx(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium",
                  overdue
                    ? "bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
                    : "bg-[var(--color-elevated)] text-[var(--color-text-secondary)]"
                )}
                title={`Start ${todo.startDate} → Due ${todo.deadline}`}
              >
                {formatDueLabel(todo.deadline)}
              </span>
            )}
            {todo.project && (
              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                {todo.project}
              </span>
            )}
            {todo.team && (
              <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[11px] font-medium text-teal-300">
                {todo.team}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          onClick={() => onEdit(todo)}
          aria-label="Edit task"
          className="rounded-md p-1.5 text-[var(--color-text-tertiary)] opacity-0 transition-opacity hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)] group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDeleteRequest(todo)}
          aria-label="Delete task"
          className="rounded-md p-1.5 text-[var(--color-text-tertiary)] opacity-0 transition-opacity hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}