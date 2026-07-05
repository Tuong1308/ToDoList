import { ListTodo, SearchX } from "lucide-react";

interface EmptyStateProps {
  isFiltered: boolean;
  onAddClick: () => void;
}

export function EmptyState({ isFiltered, onAddClick }: EmptyStateProps) {
  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
        <SearchX className="h-10 w-10 text-[var(--color-text-tertiary)]" />
        <p className="mt-3 text-sm font-medium text-[var(--color-text-primary)]">
          No matching tasks found
        </p>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Try a different search term or status filter.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <ListTodo className="h-10 w-10 text-[var(--color-text-tertiary)]" />
      <p className="mt-3 text-sm font-medium text-[var(--color-text-primary)]">
        No tasks yet
      </p>
      <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
        Get started by adding your first task.
      </p>
      <button
        onClick={onAddClick}
        className="mt-4 rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
      >
        Add Task
      </button>
    </div>
  );
}
